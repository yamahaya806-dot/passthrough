importScripts('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/vision_bundle.js');
let landmarker=null,busy=false;
self.onmessage=async e=>{
 const m=e.data||{};
 if(m.type==='init'){
  try{
   const api=self.vision||self.TasksVision||self;
   const files=await api.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/wasm');
   landmarker=await api.HandLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},
    runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5
   });
   self.postMessage({type:'ready'});
  }catch(err){self.postMessage({type:'error',message:String(err)});}
 }
 if(m.type==='frame'&&landmarker&&!busy){
  busy=true;
  try{
   const result=landmarker.detectForVideo(m.bitmap,m.timestamp);
   self.postMessage({type:'result',visible:!!(result.landmarks&&result.landmarks.length)});
  }catch(err){self.postMessage({type:'result',visible:false});}
  finally{m.bitmap.close();busy=false;}
 }
 if(m.type==='close'){if(landmarker){landmarker.close();landmarker=null;}}
};