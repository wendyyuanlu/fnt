import {describe,expect,it} from 'vitest';
import {selectionFixedPoint,selectionHandlePoints} from '../src/selection-ui';

describe('selection handles',()=>{
  const view={left:60,top:100,right:390,bottom:770};
  it('places cell handles at opposite corners, not the viewport midpoint',()=>{
    expect(selectionHandlePoints('cells',{left:100,top:160,right:250,bottom:226},view)).toEqual({start:{x:100,y:160},end:{x:250,y:226}});
  });
  it('centers row handles on the visible intersection after horizontal scrolling',()=>{
    expect(selectionHandlePoints('rows',{left:-800,top:160,right:1800,bottom:226},view)).toEqual({start:{x:225,y:160},end:{x:225,y:226}});
    expect(selectionHandlePoints('rows',{left:250,top:160,right:1800,bottom:226},view).start.x).toBe(320);
  });
  it('centers column handles on the visible intersection of a virtualized sheet',()=>{
    expect(selectionHandlePoints('columns',{left:100,top:-9000,right:250,bottom:18000},view)).toEqual({start:{x:100,y:435},end:{x:250,y:435}});
  });
  it('holds the opposite corner fixed so either endpoint can shrink or cross the other',()=>{
    const bounds={r1:2,r2:5,c1:1,c2:3};
    expect(selectionFixedPoint(bounds,'start')).toEqual({r:5,c:3});
    expect(selectionFixedPoint(bounds,'end')).toEqual({r:2,c:1});
  });
});
