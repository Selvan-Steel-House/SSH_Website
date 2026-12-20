/* Home carousel, branch details, and active section navigation. */
document.querySelectorAll(".whitehorse-products a[href]").forEach(link=>{
  link.target="_blank";
  link.relList.add("noopener","noreferrer");
});

const carousel=document.querySelector(".promo");
if(carousel){
const slides=[...carousel.querySelectorAll(".promo-slide")];
const dotsContainer=carousel.querySelector(".carousel-dots");
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let activeSlide=0, timer;
const dots=slides.map((slide,index)=>{
  slide.setAttribute("aria-label",(index+1)+" of "+slides.length);
  const dot=document.createElement("button");
  dot.type="button";
  dot.className="carousel-dot";
  dot.setAttribute("aria-label","Show banner "+(index+1)+" of "+slides.length);
  dot.addEventListener("click",()=>{showSlide(index);startTimer();});
  dotsContainer.append(dot);
  return dot;
});
function showSlide(index){
  activeSlide=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{
    slide.hidden=i!==activeSlide;
    if(i===activeSlide)dots[i].setAttribute("aria-current","true");
    else dots[i].removeAttribute("aria-current");
  });
}
function startTimer(){
  clearInterval(timer);
  if(slides.length>1&&!reducedMotion.matches&&!document.hidden&&!carousel.matches(":focus-within"))timer=setInterval(()=>showSlide(activeSlide+1),6500);
}
carousel.addEventListener("focusin",startTimer);
carousel.addEventListener("focusout",()=>setTimeout(startTimer,0));
document.addEventListener("visibilitychange",startTimer);
reducedMotion.addEventListener("change",startTimer);
showSlide(0);
startTimer();
}
const dialog=document.getElementById("branch-dialog");
dialog.querySelector("[data-close-branch]").addEventListener("click", () => dialog.close());
let lastTrigger;
document.querySelectorAll("[data-branch]").forEach(button=>button.addEventListener("click",()=>{
  const branchId=button.dataset.branch;
  if(!Object.hasOwn(branches,branchId))return;
  const {name,address,description,phone}=branches[branchId];
  document.getElementById("branch-name").textContent=name;
  document.getElementById("branch-address").textContent=address;
  document.getElementById("branch-description").textContent=description;
  document.getElementById("branch-phone").href="tel:"+phone;
  document.getElementById("branch-map").href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(name+" "+address);
  document.getElementById("branch-gallery").href=window.sshPath("store-gallery/?branch=")+encodeURIComponent(branchId);
  lastTrigger=button;
  dialog.showModal();
}));
dialog.addEventListener("close",()=>lastTrigger?.focus());
const nav=document.getElementById("navigation");
const links=[...nav.querySelectorAll("a[href^='#']")].sort((a,b)=>
  document.querySelector(a.hash).compareDocumentPosition(document.querySelector(b.hash))&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
function syncNav(){
  let active=links[0];
  for(const link of links.slice(1)){
    const section=document.querySelector(link.hash).getBoundingClientRect();
    if(section.top<=36&&section.bottom>36)active=link;
  }
  for(const link of links){if(link===active)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");}
}
document.addEventListener("scroll",syncNav,{passive:true});window.addEventListener("resize",syncNav);syncNav();
