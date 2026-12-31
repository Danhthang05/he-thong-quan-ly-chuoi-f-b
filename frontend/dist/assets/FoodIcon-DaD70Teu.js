import{c as o,h as r,j as n}from"./index-DHFN3DEo.js";import{r as l}from"./foodImages-DDww8vDj.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v=o("Clock",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=o("Flame",[["path",{d:"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z",key:"96xj49"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w=o("Plus",[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"M12 5v14",key:"s699le"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M=o("X",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]),m={sm:"w-10 h-10",md:"w-12 h-12",lg:"w-16 h-16",xl:"w-24 h-24"},x={full:"rounded-full",xl:"rounded-xl","2xl":"rounded-2xl"},j=({name:s,imageUrl:e,size:d="md",rounded:h="xl",className:u=""})=>{const i=m[d],f=x[h],k=l(s,e),[c,t]=r.useState(k);return r.useEffect(()=>{t(l(s,e))},[s,e]),n.jsx("div",{className:`${i} ${f} overflow-hidden shrink-0 ring-1 ring-kf-creamDeep bg-kf-cream shadow-sm ${u}`,children:n.jsx("img",{src:c,alt:s||"Món ăn",className:"w-full h-full object-cover",loading:"lazy",onError:()=>{const a=l(s,null);c!==a&&t(a)}})})};export{v as C,j as F,w as P,M as X,g as a};
