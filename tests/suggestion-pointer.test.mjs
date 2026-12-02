import test from 'node:test';
import assert from 'node:assert/strict';
import {bindSuggestionPointer} from '../suggestion-pointer.js';
function fixture(){
  const document=new EventTarget(),option=new EventTarget(),calls=[];
  option.ownerDocument=document;option.getBoundingClientRect=()=>({left:0,right:200,top:0,bottom:50});
  bindSuggestionPointer(option,{choose:()=>calls.push('chosen'),onStart:()=>calls.push('start'),onEnd:()=>calls.push('end')});
  const fire=(type,properties={},target=option)=>{
    const event=new Event(type,{cancelable:true});Object.assign(event,{pointerId:1,pointerType:'touch',isPrimary:true,button:0,detail:1,clientX:20,clientY:20},properties);target.dispatchEvent(event);return event;
  };
  return {calls,fire,document};
}
test('touch selection commits on pointerup even if Safari never delivers click',()=>{
  const {fire,calls}=fixture();assert.equal(fire('pointerdown').defaultPrevented,false);
  assert.deepEqual(calls,['start']);fire('pointerup');assert.deepEqual(calls,['start','chosen','end']);
  fire('click');assert.deepEqual(calls,['start','chosen','end']);
});
test('scrolling and canceled touches never choose a lift',()=>{
  const {fire,calls,document}=fixture();fire('pointerdown');fire('pointermove',{clientY:40});fire('pointerup',{clientY:20});fire('click');
  assert.deepEqual(calls,['start','end']);
  fire('pointerdown');fire('pointercancel',{},document);fire('click');assert.deepEqual(calls,['start','end','start','end']);
});
test('releasing outside an option cleans up without selecting',()=>{
  const {fire,calls,document}=fixture();fire('pointerdown');fire('pointerup',{clientX:250});assert.deepEqual(calls,['start','end']);
  fire('pointerdown');fire('pointerup',{},document);assert.deepEqual(calls,['start','end','start','end']);
});
test('mouse, keyboard-like clicks, and repeated touches remain usable',()=>{
  const {fire,calls}=fixture();fire('click',{detail:0});assert.deepEqual(calls,['chosen']);
  fire('pointerdown',{pointerType:'mouse'});assert.equal(fire('mousedown').defaultPrevented,true);fire('pointerup',{pointerType:'mouse'});fire('click');
  fire('pointerdown');fire('pointerup');assert.equal(calls.filter(call=>call==='chosen').length,3);
  fire('pointerdown',{button:2});assert.equal(calls.at(-1),'end');
  fire('click',{detail:0});assert.equal(calls.at(-1),'chosen');
});
