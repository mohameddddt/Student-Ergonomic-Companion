/*
 * Camera + MediaPipe Pose Landmarker, shared by the posture monitor and the
 * AR desk check. The model (~6 MB) is downloaded from public CDNs the first
 * time it is needed and runs in the browser (WebGL, or WASM on the CPU).
 * No frame ever leaves the device.
 */
(function () {
  'use strict';

  var VERSION = '0.10.14';
  var CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VERSION;
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

  var LM = { NOSE: 0, L_EYE: 2, R_EYE: 5, L_EAR: 7, R_EAR: 8, L_SH: 11, R_SH: 12 };

  var pending = null;

  function load() {
    if (pending) return pending;
    pending = import(CDN + '/vision_bundle.mjs')
      .catch(function () { return import(CDN); })
      .then(function (mod) {
        var lib = mod.PoseLandmarker ? mod : mod.default;
        return lib.FilesetResolver.forVisionTasks(CDN + '/wasm').then(function (fileset) {
          var make = function (delegate) {
            return lib.PoseLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: MODEL, delegate: delegate },
              runningMode: 'VIDEO',
              numPoses: 1
            });
          };
          return make('GPU').catch(function () { return make('CPU'); });
        });
      })
      .catch(function (err) { pending = null; throw err; });
    return pending;
  }

  function hasCamera() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }

  function openCamera(video) {
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then(function (stream) {
        video.srcObject = stream;
        video.setAttribute('playsinline', '');
        video.muted = true;
        return video.play().then(function () { return stream; });
      });
  }

  function stopStream(stream) {
    if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
  }

  // Returns the first person's landmarks for the current frame, or null.
  function detect(landmarker, video) {
    var res = landmarker.detectForVideo(video, performance.now());
    return (res && res.landmarks && res.landmarks[0]) || null;
  }

  function visible(p) { return p && (p.visibility === undefined || p.visibility >= 0.5); }

  window.ErgoPose = { LM: LM, load: load, hasCamera: hasCamera, openCamera: openCamera, stopStream: stopStream, detect: detect, visible: visible };
})();
