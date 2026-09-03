// #include <napi.h>
// #include <windows.h>
// #include <wincrypt.h>
// #include <winbio.h>
// #include <string>

// #pragma comment(lib, "Winbio.lib")
// #pragma comment(lib, "Crypt32.lib")

// static std::string BufferToBase64(const BYTE* data, DWORD length) {
//     DWORD outLen = 0;

//     if (!CryptBinaryToStringA(
//             data,
//             length,
//             CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
//             nullptr,
//             &outLen)) {
//         fprintf(
//             stderr,
//             "[fingerprint.node][capture] CryptBinaryToStringA (sizing) failed, err=%lu\n",
//             GetLastError()
//         );
//         return "";
//     }

//     std::string out;
//     out.resize(outLen);

//     if (!CryptBinaryToStringA(
//             data,
//             length,
//             CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
//             &out[0],
//             &outLen)) {
//         fprintf(
//             stderr,
//             "[fingerprint.node][capture] CryptBinaryToStringA (encode) failed, err=%lu\n",
//             GetLastError()
//         );
//         return "";
//     }

//     out.resize(outLen);
//     return out;
// }

// class CaptureWorker : public Napi::AsyncWorker {
// public:
//     explicit CaptureWorker(Napi::Function& callback)
//         : Napi::AsyncWorker(callback) {}

//     void Execute() override {
//         fprintf(
//             stdout,
//             "[fingerprint.node][capture] Opening WinBio session...\n"
//         );
//         fflush(stdout);

//         WINBIO_SESSION_HANDLE session = NULL;

//         HRESULT hr = WinBioOpenSession(
//             WINBIO_TYPE_FINGERPRINT,
//             WINBIO_POOL_SYSTEM,
//             WINBIO_FLAG_RAW,
//             NULL,
//             0,
//             WINBIO_DB_DEFAULT,
//             &session
//         );

//         if (FAILED(hr)) {
//             failed_ = true;
//             errorMessage_ =
//                 "WinBioOpenSession failed (hr=0x" + HrHex(hr) + ")";

//             fprintf(
//                 stderr,
//                 "[fingerprint.node][capture] ERROR: %s\n",
//                 errorMessage_.c_str()
//             );
//             fflush(stderr);
//             return;
//         }

//         fprintf(
//             stdout,
//             "[fingerprint.node][capture] Session opened. Waiting for finger on reader...\n"
//         );
//         fflush(stdout);

//         WINBIO_UNIT_ID unitId = 0;
//         PWINBIO_BIR sample = nullptr;
//         SIZE_T sampleSize = 0;
//         WINBIO_REJECT_DETAIL rejectDetail = 0;

//         hr = WinBioCaptureSample(
//             session,
//             WINBIO_PURPOSE_ENROLL_FOR_VERIFICATION,
//             WINBIO_DATA_FLAG_RAW,
//             &unitId,
//             &sample,
//             &sampleSize,
//             &rejectDetail
//         );

//         fprintf(
//             stdout,
//             "[fingerprint.node][capture] WinBioCaptureSample returned hr=0x%08X, unitId=%lu, sampleSize=%zu, rejectDetail=%lu\n",
//             static_cast<unsigned int>(hr),
//             unitId,
//             sampleSize,
//             rejectDetail
//         );
//         fflush(stdout);

//         if (FAILED(hr)) {
//             failed_ = true;
//             rejectDetail_ = rejectDetail;
//             errorMessage_ =
//                 "WinBioCaptureSample failed (hr=0x" + HrHex(hr) + ")";

//             fprintf(
//                 stderr,
//                 "[fingerprint.node][capture] ERROR: %s\n",
//                 errorMessage_.c_str()
//             );
//             fflush(stderr);

//             WinBioCloseSession(session);
//             return;
//         }

//         fprintf(
//             stdout,
//             "[fingerprint.node][capture] Sample captured. Base64-encoding %zu bytes...\n",
//             sampleSize
//         );
//         fflush(stdout);

//         templateReference_ = BufferToBase64(
//             reinterpret_cast<const BYTE*>(sample),
//             static_cast<DWORD>(sampleSize)
//         );

//         WinBioFree(sample);
//         WinBioCloseSession(session);

//         if (templateReference_.empty()) {
//             failed_ = true;
//             errorMessage_ = "Failed to base64-encode captured sample";

//             fprintf(
//                 stderr,
//                 "[fingerprint.node][capture] ERROR: %s\n",
//                 errorMessage_.c_str()
//             );
//             fflush(stderr);
//             return;
//         }

//         fprintf(
//             stdout,
//             "[fingerprint.node][capture] SUCCESS. templateReference length=%zu chars\n",
//             templateReference_.size()
//         );
//         fflush(stdout);

//         success_ = true;
//     }

//     void OnOK() override {
//         Napi::HandleScope scope(Env());

//         Napi::Object result = Napi::Object::New(Env());

//         if (success_) {
//             result.Set(
//                 "success",
//                 Napi::Boolean::New(Env(), true)
//             );

//             result.Set(
//                 "templateReference",
//                 Napi::String::New(Env(), templateReference_)
//             );
//         } else {
//             result.Set(
//                 "success",
//                 Napi::Boolean::New(Env(), false)
//             );

//             result.Set(
//                 "error",
//                 Napi::String::New(Env(), errorMessage_)
//             );

//             result.Set(
//                 "rejectDetail",
//                 Napi::Number::New(Env(), rejectDetail_)
//             );
//         }

//         Callback().Call({
//             Env().Null(),
//             result
//         });
//     }

//     void OnError(const Napi::Error& e) override {
//         Napi::HandleScope scope(Env());

//         Callback().Call({
//             e.Value(),
//             Env().Undefined()
//         });
//     }

// private:
//     static std::string HrHex(HRESULT hr) {
//         char buf[16];

//         sprintf_s(
//             buf,
//             "%08X",
//             static_cast<unsigned int>(hr)
//         );

//         return std::string(buf);
//     }

//     bool success_ = false;
//     bool failed_ = false;
//     std::string templateReference_;
//     std::string errorMessage_;
//     WINBIO_REJECT_DETAIL rejectDetail_ = 0;
// };

// Napi::Value Capture(const Napi::CallbackInfo& info) {
//     Napi::Env env = info.Env();

//     if (info.Length() < 1 || !info[0].IsFunction()) {
//         Napi::TypeError::New(
//             env,
//             "capture(callback) expects a callback function"
//         ).ThrowAsJavaScriptException();

//         return env.Null();
//     }

//     Napi::Function callback = info[0].As<Napi::Function>();

//     (new CaptureWorker(callback))->Queue();

//     return env.Undefined();
// }

// Napi::Object Init(Napi::Env env, Napi::Object exports) {
//     exports.Set(
//         "capture",
//         Napi::Function::New(env, Capture)
//     );

//     return exports;
// }

// NODE_API_MODULE(fingerprint, Init)


// fingerprint.cpp
#include <napi.h>
#include <windows.h>
#include <wincrypt.h>
#include <string>
#include <vector>
#include <cstdio>

// DigitalPersona SDK headers
#include "dpfpdd.h"
#include "dpfj.h"

#pragma comment(lib, "dpfpdd.lib")
#pragma comment(lib, "dpfj.lib")
#pragma comment(lib, "Crypt32.lib")

static std::string BufferToBase64(const BYTE* data, DWORD length) {
    if (!data || length == 0) return "";

    DWORD outLen = 0;
    if (!CryptBinaryToStringA(data, length,
            CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
            nullptr, &outLen)) {
        return "";
    }

    std::string out;
    out.resize(outLen);

    if (!CryptBinaryToStringA(data, length,
            CRYPT_STRING_BASE64 | CRYPT_STRING_NOCRLF,
            &out[0], &outLen)) {
        return "";
    }

    out.resize(outLen);
    return out;
}


static std::vector<BYTE> Base64ToBuffer(const std::string& b64) {
    std::vector<BYTE> result;
    if (b64.empty()) return result;

    DWORD outLen = 0;
    if (!CryptStringToBinaryA(b64.c_str(), (DWORD)b64.length(),
            CRYPT_STRING_BASE64, nullptr, &outLen, nullptr, nullptr)) {
        return result;
    }

    result.resize(outLen);
    if (!CryptStringToBinaryA(b64.c_str(), (DWORD)b64.length(),
            CRYPT_STRING_BASE64, result.data(), &outLen, nullptr, nullptr)) {
        result.clear();
    }
    return result;
}

class CaptureWorker : public Napi::AsyncWorker {
public:
    explicit CaptureWorker(Napi::Function& callback)
        : Napi::AsyncWorker(callback) {}

    void Execute() override {
        fprintf(stdout, "[fingerprint.node] Opening DigitalPersona device...\n");
        fflush(stdout);

        int result = dpfpdd_init();
        if (result != DPFPDD_SUCCESS) {
            failed_ = true;
            errorMessage_ = "dpfpdd_init failed, code=" + std::to_string(result);
            fprintf(stderr, "[fingerprint.node] ERROR: %s\n", errorMessage_.c_str());
            return;
        }

        DPFPDD_DEV dev = nullptr;
        result = dpfpdd_open(NULL, &dev);  
        if (result != DPFPDD_SUCCESS || !dev) {
            failed_ = true;
            errorMessage_ = "dpfpdd_open failed, code=" + std::to_string(result);
            fprintf(stderr, "[fingerprint.node] ERROR: %s\n", errorMessage_.c_str());
            dpfpdd_exit();
            return;
        }

        fprintf(stdout, "[fingerprint.node] Device opened. Waiting for finger...\n");
        fflush(stdout);

        DPFPDD_CAPTURE_PARAM cparam = {0};
        cparam.size       = sizeof(cparam);
        cparam.image_fmt  = DPFPDD_IMG_FMT_ISOIEC19794; 
        cparam.image_proc = DPFPDD_IMG_PROC_NONE;
        cparam.image_res  = 500;

        DPFPDD_CAPTURE_RESULT cresult = {0};
        cresult.size      = sizeof(cresult);
        cresult.info.size = sizeof(cresult.info);

        unsigned int imageSize = 0;
        result = dpfpdd_capture(dev, &cparam, -1, &cresult, &imageSize, nullptr);

        if (result != DPFPDD_SUCCESS && result != DPFPDD_E_MORE_DATA) {
            failed_ = true;
            errorMessage_ = "dpfpdd_capture (size) failed, code=" + std::to_string(result);
            fprintf(stderr, "[fingerprint.node] ERROR: %s\n", errorMessage_.c_str());
            dpfpdd_close(dev);
            dpfpdd_exit();
            return;
        }

        std::vector<unsigned char> image(imageSize);

        // Real capture
        result = dpfpdd_capture(dev, &cparam, -1, &cresult, &imageSize, image.data());

        if (result != DPFPDD_SUCCESS || !cresult.success) {
            failed_ = true;
            errorMessage_ = "dpfpdd_capture failed, code=" + std::to_string(result) +
                            ", quality=0x" + std::to_string(cresult.quality);
            fprintf(stderr, "[fingerprint.node] ERROR: %s\n", errorMessage_.c_str());
            dpfpdd_close(dev);
            dpfpdd_exit();
            return;
        }

        fprintf(stdout, "[fingerprint.node] Image captured (%u bytes). Creating FMD...\n", imageSize);
        fflush(stdout);

        unsigned int fmdSize = MAX_FMD_SIZE;
        std::vector<unsigned char> fmd(fmdSize);

        result = dpfj_create_fmd_from_fid(
            DPFJ_FID_ISO_19794_4_2005,   
            image.data(),
            imageSize,
            DPFJ_FMD_ANSI_378_2004,      
            fmd.data(),
            &fmdSize
        );

        dpfpdd_close(dev);
        dpfpdd_exit();

        if (result != DPFJ_SUCCESS) {
            failed_ = true;
            errorMessage_ = "dpfj_create_fmd_from_fid failed, code=" + std::to_string(result);
            fprintf(stderr, "[fingerprint.node] ERROR: %s\n", errorMessage_.c_str());
            return;
        }

        fmd.resize(fmdSize);
        templateReference_ = BufferToBase64(fmd.data(), (DWORD)fmd.size());

        if (templateReference_.empty()) {
            failed_ = true;
            errorMessage_ = "Failed to base64-encode FMD";
            return;
        }

        fprintf(stdout, "[fingerprint.node] SUCCESS. Template length = %zu chars\n",
                templateReference_.size());
        fflush(stdout);

        success_ = true;
    }

    void OnOK() override {
        Napi::HandleScope scope(Env());
        Napi::Object result = Napi::Object::New(Env());

        if (success_) {
            result.Set("success", Napi::Boolean::New(Env(), true));
            result.Set("templateReference", Napi::String::New(Env(), templateReference_));
        } else {
            result.Set("success", Napi::Boolean::New(Env(), false));
            result.Set("error", Napi::String::New(Env(), errorMessage_));
        }

        Callback().Call({ Env().Null(), result });
    }

    void OnError(const Napi::Error& e) override {
        Napi::HandleScope scope(Env());
        Callback().Call({ e.Value(), Env().Undefined() });
    }

private:
    bool success_ = false;
    bool failed_ = false;
    std::string templateReference_;
    std::string errorMessage_;
};

class MatchWorker : public Napi::AsyncWorker {
public:
    MatchWorker(Napi::Function& callback,
                const std::string& enrolledB64,
                const std::string& probeB64)
        : Napi::AsyncWorker(callback),
          enrolledB64_(enrolledB64),
          probeB64_(probeB64) {}

    void Execute() override {
        auto enrolled = Base64ToBuffer(enrolledB64_);
        auto probe    = Base64ToBuffer(probeB64_);

        if (enrolled.empty() || probe.empty()) {
            failed_ = true;
            errorMessage_ = "Invalid base64 template(s)";
            return;
        }

        unsigned int score = 0;
        int result = dpfj_compare(
            DPFJ_FMD_ANSI_378_2004,
            enrolled.data(), (unsigned int)enrolled.size(), 0,
            DPFJ_FMD_ANSI_378_2004,
            probe.data(),    (unsigned int)probe.size(),    0,
            &score
        );

        if (result != DPFJ_SUCCESS) {
            failed_ = true;
            errorMessage_ = "dpfj_compare failed, code=" + std::to_string(result);
            return;
        }

        score_   = score;
        isMatch_ = (score < 2147);   
        success_ = true;
    }

    void OnOK() override {
        Napi::HandleScope scope(Env());
        Napi::Object result = Napi::Object::New(Env());

        if (success_) {
            result.Set("success", Napi::Boolean::New(Env(), true));
            result.Set("score",   Napi::Number::New(Env(), score_));
            result.Set("isMatch", Napi::Boolean::New(Env(), isMatch_));
        } else {
            result.Set("success", Napi::Boolean::New(Env(), false));
            result.Set("error",   Napi::String::New(Env(), errorMessage_));
        }

        Callback().Call({ Env().Null(), result });
    }

private:
    std::string enrolledB64_;
    std::string probeB64_;
    bool success_ = false;
    bool failed_  = false;
    std::string errorMessage_;
    unsigned int score_ = 0;
    bool isMatch_ = false;
};

Napi::Value Capture(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();

    if (info.Length() < 1 || !info[0].IsFunction()) {
        Napi::TypeError::New(env, "capture(callback) expects a callback").ThrowAsJavaScriptException();
        return env.Null();
    }

    Napi::Function callback = info[0].As<Napi::Function>();
    (new CaptureWorker(callback))->Queue();
    return env.Undefined();
}

Napi::Value Match(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();

    if (info.Length() < 3 ||
        !info[0].IsString() ||
        !info[1].IsString() ||
        !info[2].IsFunction()) {
        Napi::TypeError::New(env,
            "match(enrolledTemplateB64, probeTemplateB64, callback)").ThrowAsJavaScriptException();
        return env.Null();
    }

    std::string enrolled = info[0].As<Napi::String>().Utf8Value();
    std::string probe    = info[1].As<Napi::String>().Utf8Value();
    Napi::Function callback = info[2].As<Napi::Function>();

    (new MatchWorker(callback, enrolled, probe))->Queue();
    return env.Undefined();
}

Napi::Object Init(Napi::Env env, Napi::Object exports) {
    exports.Set("capture", Napi::Function::New(env, Capture));
    exports.Set("match",   Napi::Function::New(env, Match));
    return exports;
}

NODE_API_MODULE(fingerprint, Init)