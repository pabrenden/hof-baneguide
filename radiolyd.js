/* Kjører i lydtråden: gjør mikrofonlyden om til 16 kHz mono og sender den videre i biter på 160 ms */
registerProcessor('hof-mikk',class extends AudioWorkletProcessor{
  constructor(){super();this.f=sampleRate/16000;this.o=new Float32Array(2560);this.n=0;this.s=0;this.v=0}
  // Hver nye måling er snittet av de gamle den dekker. Det demper også det som er for lyst til å få plass
  process(inn){const x=inn[0]&&inn[0][0];if(!x)return true;for(let i=0;i<x.length;i++){let v=1;while(this.v+v>=this.f){const d=this.f-this.v;this.o[this.n++]=(this.s+x[i]*d)/this.f;v-=d;this.s=0;this.v=0;if(this.n==2560){this.port.postMessage(this.o,[this.o.buffer]);this.o=new Float32Array(2560);this.n=0}}this.s+=x[i]*v;this.v+=v}return true}
});
