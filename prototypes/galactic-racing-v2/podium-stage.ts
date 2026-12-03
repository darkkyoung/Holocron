import * as T from 'three';
import {box} from './track';
export function podiumStage(scene:T.Scene){
 const root=new T.Group();root.visible=false;scene.add(root);
 const floor=box(90,1,46,0x132638);floor.position.y=-.6;root.add(floor);
 const back=box(88,25,1,0x0d1b2b);back.position.set(0,12,-15);root.add(back);
 for(const x of [-40,-28,28,40]){const bar=box(.3,23,.3,0x5abbd2);bar.position.set(x,11,-13);root.add(bar);}
 const positions=[[0,11,0],[-21,7,0],[21,4,0]];
 for(let rank=0;rank<3;rank++){const [x,h]=positions[rank],block=box(17,h,18,rank===0?0xb69741:0x3c596f);block.position.set(x,h/2,0);root.add(block);
  const trim=box(17.2,.2,18.2,rank===0?0xffd557:0x9de6ff);trim.position.set(x,h,0);root.add(trim);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle=rank===0?'#fff2a8':'#d6f7ff';ctx.font='bold 86px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P'+(rank+1),128,64);
  const label=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));label.position.set(x,h/2,9.1);root.add(label);
 }
 const trophy=new T.Mesh(new T.OctahedronGeometry(2.2),new T.MeshBasicMaterial({color:0xffde64}));trophy.position.set(0,21,-8);root.add(trophy);
 const geom=new T.PlaneGeometry(.45,1.6),material=new T.MeshBasicMaterial({color:0xffdd69,side:T.DoubleSide,transparent:true,opacity:.75});
 const confetti=new T.InstancedMesh(geom,material,32);confetti.frustumCulled=false;root.add(confetti);
 const dummy=new T.Object3D();

 return {root,positions,update(stage:string,cycle:number,winnerVisible:boolean,reduced:boolean){
  trophy.visible=winnerVisible;trophy.rotation.y=cycle/2200;
  confetti.visible=stage==='celebration'&&!reduced;
  if(confetti.visible){const age=(cycle-24000)/1000;for(let i=0;i<32;i++){dummy.position.set(Math.sin(i*13.31)*35,26-((age*4+i*1.37)%25),Math.cos(i*8.31)*12);dummy.rotation.set(age*.5+i,age+i*.2,i);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix);}confetti.instanceMatrix.needsUpdate=true;}
 }};
}
