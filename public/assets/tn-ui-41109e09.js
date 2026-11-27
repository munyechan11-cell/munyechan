(function(){
  var hero=document.getElementById('top');
  if(!hero)return;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 현장에서 센 숫자는 0부터 다시 센다(끝값은 항상 원문으로 돌려 놓는다)
  if(!reduce){
    hero.querySelectorAll('[data-count]').forEach(function(el){
      var orig=el.textContent,to=+el.getAttribute('data-count'),pre=el.getAttribute('data-pre')||'',suf=el.getAttribute('data-suf')||'';
      var delay=900,dur=1400,start=null;
      el.textContent=pre+'0'+suf;
      setTimeout(function(){
        var step=function(ts){
          if(start===null)start=ts;
          var p=Math.min((ts-start)/dur,1),e=1-Math.pow(1-p,3);
          el.textContent=p<1?pre+Math.round(to*e)+suf:orig;
          if(p<1)requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },delay);
      setTimeout(function(){el.textContent=orig},delay+dur+400);
    });
  }

  // 띠 멈춤
  var band=document.querySelector('.tn-band'),btn=document.querySelector('.tn-pause');
  if(band&&btn){
    if(reduce){band.classList.add('is-paused');btn.hidden=true}
    btn.addEventListener('click',function(){
      var on=band.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed',on?'true':'false');
      btn.textContent=on?'다시 흐르기':'멈추기';
    });
  }
})();
