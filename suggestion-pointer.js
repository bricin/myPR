// Select on a completed pointer tap rather than relying on Safari's later click.
// Leave touch pointerdown uncanceled so native scrolling remains available.
export function bindSuggestionPointer(option,{choose,onStart,onEnd}) {
  let pointer=null,ignoreClick=false;
  const document=option.ownerDocument;
  function finish() {
    if(!pointer)return;
    pointer=null;
    document.removeEventListener('pointerup',outsideEnd);
    document.removeEventListener('pointercancel',outsideEnd);
    onEnd();
  }
  function outsideEnd(event) {if(pointer?.id===event.pointerId)finish();}
  option.addEventListener('pointerdown',event=>{
    if(event.isPrimary===false||event.button!==0)return;
    finish();ignoreClick=true;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
    document.addEventListener('pointerup',outsideEnd);
    document.addEventListener('pointercancel',outsideEnd);
    onStart();
  });
  option.addEventListener('pointermove',event=>{
    if(pointer?.id===event.pointerId&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>10)pointer.moved=true;
  });
  option.addEventListener('pointerup',event=>{
    if(pointer?.id!==event.pointerId)return;
    const rect=option.getBoundingClientRect();
    const tapped=!pointer.moved&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<=10&&event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
    try{if(tapped)choose();}finally{finish();}
  });
  // Retain input focus for mouse users; touch selection has already committed
  // by the time any synthesized mouse events arrive.
  option.addEventListener('mousedown',event=>event.preventDefault());
  option.addEventListener('click',event=>{
    if(ignoreClick&&event.detail!==0){ignoreClick=false;event.preventDefault();return;}
    choose(); // Assistive technology can activate an option without pointers.
  });
}
