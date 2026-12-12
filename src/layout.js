// Work in CSS pixels. Reserve space for controls before fitting the illustration.
export function phoneLayout(w,h,insetTop=0,insetBottom=0){
  const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const edge=Math.round(limit(w*.05,14,28));
  const top=Math.max(edge,insetTop+8);
  const box=Math.round(limit(w*.132,48,60));
  const usable=h-insetTop-insetBottom;
  const foot=Math.max(Math.round(usable*.053),insetBottom+14);
  const play=Math.round(limit(usable*.098,58,84));
  const ranks=Math.round(limit(usable*.094,64,82));
  const gap=Math.round(limit(usable*.02,12,20));
  const firstButton=h-foot-play-ranks-gap;
  const headerEnd=top+box;
  const space=Math.max(1,firstButton-headerEnd);
  const logoWidth=Math.min(w*.84,space*.79);
  const logoHeight=logoWidth*.536;
  const heroWidth=Math.min(w*.56,space*.436);
  const spare=Math.max(0,space-logoHeight-heroWidth*.72);
  const logoY=headerEnd+spare*.29+logoHeight/2;
  const heroY=firstButton-spare*.29-heroWidth*.09;
  const padHeight=Math.round(limit(usable*.088,60,78));
  const padBottom=Math.max(Math.round(usable*.04),insetBottom+12);
  // The rider's head at full height is about .69 field units above the baseline.
  // Leave a separate strip between the trough and the controls for trick callouts.
  const waterTop=headerEnd+84;
  const waterBottom=h-padHeight-padBottom-48;
  const target=insetTop+usable*.67;
  const field=Math.max(1,Math.min(w*1.23,(waterBottom-waterTop)/.8,(target-waterTop)/.69));
  const baseline=Math.min(target,waterBottom-field*.11);
  return {top,edge,box,foot,play,ranks,gap,logoWidth,logoY,heroWidth,heroY,
    padBottom,padHeight,field,baseline};
}
