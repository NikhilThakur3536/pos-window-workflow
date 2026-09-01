{
  "targets": [
    {
      "target_name": "fingerprint",
      "sources": [ "fingerprint_addon.cc" ],
      "include_dirs": [
        "<!@(node -p \"require('node-addon-api').include\")"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ],
      "conditions": [
        ['OS=="win"', {
          "libraries": [ "Winbio.lib", "Crypt32.lib" ],
          "msvs_settings": {
            "VCCLCompilerTool": { "ExceptionHandling": 1 }
          }
        }, {
          # This addon only makes sense on Windows (WinBio is a Windows-only API).
          "sources": []
        }]
      ]
    }
  ]
}
