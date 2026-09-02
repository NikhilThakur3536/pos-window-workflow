#include <napi.h>
#include <windows.h>
#include <wincrypt.h>
#include <winbio.h>
#include <string>

#pragma comment(lib, "Winbio.lib")
#pragma comment(lib, "Crypt32.lib")

static std::string BufferToBase64(const BYTE* data, DWORD length) {
    DWORD outLen = 0;

    if (!CryptBinaryToStringA(
            data,
            length,
            CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
            nullptr,
            &outLen)) {
        fprintf(
            stderr,
            "[fingerprint.node][capture] CryptBinaryToStringA (sizing) failed, err=%lu\n",
            GetLastError()
        );
        return "";
    }

    std::string out;
    out.resize(outLen);

    if (!CryptBinaryToStringA(
            data,
            length,
            CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
            &out[0],
            &outLen)) {
        fprintf(
            stderr,
            "[fingerprint.node][capture] CryptBinaryToStringA (encode) failed, err=%lu\n",
            GetLastError()
        );
        return "";
    }

    out.resize(outLen);
    return out;
}

class CaptureWorker : public Napi::AsyncWorker {
public:
    explicit CaptureWorker(Napi::Function& callback)
        : Napi::AsyncWorker(callback) {}

    void Execute() override {
        fprintf(
            stdout,
            "[fingerprint.node][capture] Opening WinBio session...\n"
        );
        fflush(stdout);

        WINBIO_SESSION_HANDLE session = NULL;

        HRESULT hr = WinBioOpenSession(
            WINBIO_TYPE_FINGERPRINT,
            WINBIO_POOL_SYSTEM,
            WINBIO_FLAG_RAW,
            NULL,
            0,
            WINBIO_DB_DEFAULT,
            &session
        );

        if (FAILED(hr)) {
            failed_ = true;
            errorMessage_ =
                "WinBioOpenSession failed (hr=0x" + HrHex(hr) + ")";

            fprintf(
                stderr,
                "[fingerprint.node][capture] ERROR: %s\n",
                errorMessage_.c_str()
            );
            fflush(stderr);
            return;
        }

        fprintf(
            stdout,
            "[fingerprint.node][capture] Session opened. Waiting for finger on reader...\n"
        );
        fflush(stdout);

        WINBIO_UNIT_ID unitId = 0;
        PWINBIO_BIR sample = nullptr;
        SIZE_T sampleSize = 0;
        WINBIO_REJECT_DETAIL rejectDetail = 0;

        hr = WinBioCaptureSample(
            session,
            WINBIO_PURPOSE_ENROLL_FOR_VERIFICATION,
            WINBIO_DATA_FLAG_RAW,
            &unitId,
            &sample,
            &sampleSize,
            &rejectDetail
        );

        fprintf(
            stdout,
            "[fingerprint.node][capture] WinBioCaptureSample returned hr=0x%08X, unitId=%lu, sampleSize=%zu, rejectDetail=%lu\n",
            static_cast<unsigned int>(hr),
            unitId,
            sampleSize,
            rejectDetail
        );
        fflush(stdout);

        if (FAILED(hr)) {
            failed_ = true;
            rejectDetail_ = rejectDetail;
            errorMessage_ =
                "WinBioCaptureSample failed (hr=0x" + HrHex(hr) + ")";

            fprintf(
                stderr,
                "[fingerprint.node][capture] ERROR: %s\n",
                errorMessage_.c_str()
            );
            fflush(stderr);

            WinBioCloseSession(session);
            return;
        }

        fprintf(
            stdout,
            "[fingerprint.node][capture] Sample captured. Base64-encoding %zu bytes...\n",
            sampleSize
        );
        fflush(stdout);

        templateReference_ = BufferToBase64(
            reinterpret_cast<const BYTE*>(sample),
            static_cast<DWORD>(sampleSize)
        );

        WinBioFree(sample);
        WinBioCloseSession(session);

        if (templateReference_.empty()) {
            failed_ = true;
            errorMessage_ = "Failed to base64-encode captured sample";

            fprintf(
                stderr,
                "[fingerprint.node][capture] ERROR: %s\n",
                errorMessage_.c_str()
            );
            fflush(stderr);
            return;
        }

        fprintf(
            stdout,
            "[fingerprint.node][capture] SUCCESS. templateReference length=%zu chars\n",
            templateReference_.size()
        );
        fflush(stdout);

        success_ = true;
    }

    void OnOK() override {
        Napi::HandleScope scope(Env());

        Napi::Object result = Napi::Object::New(Env());

        if (success_) {
            result.Set(
                "success",
                Napi::Boolean::New(Env(), true)
            );

            result.Set(
                "templateReference",
                Napi::String::New(Env(), templateReference_)
            );
        } else {
            result.Set(
                "success",
                Napi::Boolean::New(Env(), false)
            );

            result.Set(
                "error",
                Napi::String::New(Env(), errorMessage_)
            );

            result.Set(
                "rejectDetail",
                Napi::Number::New(Env(), rejectDetail_)
            );
        }

        Callback().Call({
            Env().Null(),
            result
        });
    }

    void OnError(const Napi::Error& e) override {
        Napi::HandleScope scope(Env());

        Callback().Call({
            e.Value(),
            Env().Undefined()
        });
    }

private:
    static std::string HrHex(HRESULT hr) {
        char buf[16];

        sprintf_s(
            buf,
            "%08X",
            static_cast<unsigned int>(hr)
        );

        return std::string(buf);
    }

    bool success_ = false;
    bool failed_ = false;
    std::string templateReference_;
    std::string errorMessage_;
    WINBIO_REJECT_DETAIL rejectDetail_ = 0;
};

Napi::Value Capture(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();

    if (info.Length() < 1 || !info[0].IsFunction()) {
        Napi::TypeError::New(
            env,
            "capture(callback) expects a callback function"
        ).ThrowAsJavaScriptException();

        return env.Null();
    }

    Napi::Function callback = info[0].As<Napi::Function>();

    (new CaptureWorker(callback))->Queue();

    return env.Undefined();
}

Napi::Object Init(Napi::Env env, Napi::Object exports) {
    exports.Set(
        "capture",
        Napi::Function::New(env, Capture)
    );

    return exports;
}

NODE_API_MODULE(fingerprint, Init)

