var P=globalThis,L=P.ShadowRoot&&(P.ShadyCSS===void 0||P.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Q=Symbol(),Z=new WeakMap,M=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==Q)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(L&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Z.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Z.set(e,t))}return t}toString(){return this.cssText}},R=o=>new M(typeof o=="string"?o:o+"",void 0,Q);var tt=(o,t)=>{if(L)o.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=P.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,o.appendChild(s)}},I=L?o=>o:o=>o instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return R(e)})(o):o;var{is:bt,defineProperty:yt,getOwnPropertyDescriptor:xt,getOwnPropertyNames:wt,getOwnPropertySymbols:At,getPrototypeOf:St}=Object,U=globalThis,et=U.trustedTypes,Et=et?et.emptyScript:"",Ct=U.reactiveElementPolyfillSupport,S=(o,t)=>o,D={toAttribute(o,t){switch(t){case Boolean:o=o?Et:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,t){let e=o;switch(t){case Boolean:e=o!==null;break;case Number:e=o===null?null:Number(o);break;case Object:case Array:try{e=JSON.parse(o)}catch{e=null}}return e}},it=(o,t)=>!bt(o,t),st={attribute:!0,type:String,converter:D,reflect:!1,useDefault:!1,hasChanged:it};Symbol.metadata??=Symbol("metadata"),U.litPropertyMetadata??=new WeakMap;var g=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=st){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&yt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:n}=xt(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:i,set(r){let c=i?.call(this);n?.call(this,r),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??st}static _$Ei(){if(this.hasOwnProperty(S("elementProperties")))return;let t=St(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(S("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(S("properties"))){let e=this.properties,s=[...wt(e),...At(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(I(i))}else t!==void 0&&e.push(I(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return tt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:D).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),r=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:D;this._$Em=i;let c=r.fromAttribute(e,n.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,n){if(t!==void 0){let r=this.constructor;if(i===!1&&(n=this[t]),s??=r.getPropertyOptions(t),!((s.hasChanged??it)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:n},r){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),n!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:r}=n,c=this[i];r!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,n,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};g.elementStyles=[],g.shadowRootOptions={mode:"open"},g[S("elementProperties")]=new Map,g[S("finalized")]=new Map,Ct?.({ReactiveElement:g}),(U.reactiveElementVersions??=[]).push("2.1.2");var V=globalThis,nt=o=>o,H=V.trustedTypes,ot=H?H.createPolicy("lit-html",{createHTML:o=>o}):void 0,ht="$lit$",f=`lit$${Math.random().toFixed(9).slice(2)}$`,pt="?"+f,kt=`<${pt}>`,y=document,C=()=>y.createComment(""),k=o=>o===null||typeof o!="object"&&typeof o!="function",K=Array.isArray,Tt=o=>K(o)||typeof o?.[Symbol.iterator]=="function",j=`[ 	
\f\r]`,E=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,rt=/-->/g,at=/>/g,$=RegExp(`>|${j}(?:([^\\s"'>=/]+)(${j}*=${j}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),lt=/'/g,ct=/"/g,ut=/^(?:script|style|textarea|title)$/i,Y=o=>(t,...e)=>({_$litType$:o,strings:t,values:e}),d=Y(1),Xt=Y(2),Zt=Y(3),x=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),dt=new WeakMap,b=y.createTreeWalker(y,129);function _t(o,t){if(!K(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return ot!==void 0?ot.createHTML(t):t}var Ot=(o,t)=>{let e=o.length-1,s=[],i,n=t===2?"<svg>":t===3?"<math>":"",r=E;for(let c=0;c<e;c++){let a=o[c],p,u,h=-1,_=0;for(;_<a.length&&(r.lastIndex=_,u=r.exec(a),u!==null);)_=r.lastIndex,r===E?u[1]==="!--"?r=rt:u[1]!==void 0?r=at:u[2]!==void 0?(ut.test(u[2])&&(i=RegExp("</"+u[2],"g")),r=$):u[3]!==void 0&&(r=$):r===$?u[0]===">"?(r=i??E,h=-1):u[1]===void 0?h=-2:(h=r.lastIndex-u[2].length,p=u[1],r=u[3]===void 0?$:u[3]==='"'?ct:lt):r===ct||r===lt?r=$:r===rt||r===at?r=E:(r=$,i=void 0);let m=r===$&&o[c+1].startsWith("/>")?" ":"";n+=r===E?a+kt:h>=0?(s.push(p),a.slice(0,h)+ht+a.slice(h)+f+m):a+f+(h===-2?c:m)}return[_t(o,n+(o[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},T=class o{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let n=0,r=0,c=t.length-1,a=this.parts,[p,u]=Ot(t,e);if(this.el=o.createElement(p,s),b.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=b.nextNode())!==null&&a.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(ht)){let _=u[r++],m=i.getAttribute(h).split(f),N=/([.?@])?(.*)/.exec(_);a.push({type:1,index:n,name:N[2],strings:m,ctor:N[1]==="."?F:N[1]==="?"?B:N[1]==="@"?W:A}),i.removeAttribute(h)}else h.startsWith(f)&&(a.push({type:6,index:n}),i.removeAttribute(h));if(ut.test(i.tagName)){let h=i.textContent.split(f),_=h.length-1;if(_>0){i.textContent=H?H.emptyScript:"";for(let m=0;m<_;m++)i.append(h[m],C()),b.nextNode(),a.push({type:2,index:++n});i.append(h[_],C())}}}else if(i.nodeType===8)if(i.data===pt)a.push({type:2,index:n});else{let h=-1;for(;(h=i.data.indexOf(f,h+1))!==-1;)a.push({type:7,index:n}),h+=f.length-1}n++}}static createElement(t,e){let s=y.createElement("template");return s.innerHTML=t,s}};function w(o,t,e=o,s){if(t===x)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,n=k(t)?void 0:t._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(o),i._$AT(o,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=w(o,i._$AS(o,t.values),i,s)),t}var z=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??y).importNode(e,!0);b.currentNode=i;let n=b.nextNode(),r=0,c=0,a=s[0];for(;a!==void 0;){if(r===a.index){let p;a.type===2?p=new O(n,n.nextSibling,this,t):a.type===1?p=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(p=new q(n,this,t)),this._$AV.push(p),a=s[++c]}r!==a?.index&&(n=b.nextNode(),r++)}return b.currentNode=y,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},O=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=w(this,t,e),k(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==x&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Tt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&k(this._$AH)?this._$AA.nextSibling.data=t:this.T(y.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=T.createElement(_t(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let n=new z(i,this),r=n.u(this.options);n.p(e),this.T(r),this._$AH=n}}_$AC(t){let e=dt.get(t.strings);return e===void 0&&dt.set(t.strings,e=new T(t)),e}k(t){K(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let n of t)i===e.length?e.push(s=new o(this.O(C()),this.O(C()),this,this.options)):s=e[i],s._$AI(n),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=nt(t).nextSibling;nt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},A=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let n=this.strings,r=!1;if(n===void 0)t=w(this,t,e,0),r=!k(t)||t!==this._$AH&&t!==x,r&&(this._$AH=t);else{let c=t,a,p;for(t=n[0],a=0;a<n.length-1;a++)p=w(this,c[s+a],e,a),p===x&&(p=this._$AH[a]),r||=!k(p)||p!==this._$AH[a],p===l?t=l:t!==l&&(t+=(p??"")+n[a+1]),this._$AH[a]=p}r&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},F=class extends A{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},B=class extends A{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},W=class extends A{constructor(t,e,s,i,n){super(t,e,s,i,n),this.type=5}_$AI(t,e=this){if((t=w(this,t,e,0)??l)===x)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},q=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){w(this,t)}};var Nt=V.litHtmlPolyfillSupport;Nt?.(T,O),(V.litHtmlVersions??=[]).push("3.3.3");var mt=(o,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let n=e?.renderBefore??null;s._$litPart$=i=new O(t.insertBefore(C(),n),n,void 0,e??{})}return i._$AI(o),i};var G=globalThis,v=class extends g{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=mt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return x}};v._$litElement$=!0,v.finalized=!0,G.litElementHydrateSupport?.({LitElement:v});var Pt=G.litElementPolyfillSupport;Pt?.({LitElement:v});(G.litElementVersions??=[]).push("4.2.2");var gt=`:host {
  --mdc-icon-size: 20px;
  --low-color: var(--warning-color, #ffa600);
  --eat-color: var(--success-color, #43a047);
}
button {
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.muted {
  color: var(--secondary-text-color);
}

.header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 12px;
}
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  color: var(--primary-color);
  --mdc-icon-size: 26px;
}
.heading {
  display: grid;
  gap: 2px;
  min-width: 0;
}
.title {
  font-size: 1.25em;
  font-weight: 500;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 10px;
  color: var(--secondary-text-color);
  font-size: 0.875em;
}
.chip {
  display: flex;
  align-items: center;
  gap: 3px;
  --mdc-icon-size: 16px;
}
.chip.alert {
  color: var(--error-color, #db4437);
}

.content {
  display: grid;
  gap: 12px;
  padding: 0 16px 16px;
}
h3 {
  margin: 4px 0 -4px;
  font-size: 0.8em;
  font-weight: 500;
  color: var(--secondary-text-color);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

/* Manual feed */
.feed {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stepper {
  display: flex;
  align-items: center;
  flex: 1;
  border-radius: 24px;
  background: var(--secondary-background-color);
}
.stepper > button:not(.count) {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
}
.count {
  flex: 1;
  color: var(--secondary-text-color);
}
.count-value {
  font-size: 1.25em;
  font-weight: 500;
  color: var(--primary-text-color);
  font-variant-numeric: tabular-nums;
}
.feed-button {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 20px;
  border-radius: 20px;
  background: var(--primary-color);
  color: var(--text-primary-color);
  font-weight: 500;
  white-space: nowrap;
}
.feed-button.confirming {
  background: var(--low-color);
}

/* Food and desiccant */
.supplies {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
}
.tile {
  display: grid;
  gap: 8px;
  padding: 10px 12px 12px;
  border-radius: 12px;
  background: var(--secondary-background-color);
  --bar-color: var(--primary-color);
}
.tile.low {
  --bar-color: var(--low-color);
}
.tile-head {
  display: flex;
  align-items: center;
  gap: 6px;
  text-align: start;
  --mdc-icon-size: 18px;
}
.tile-head ha-state-icon {
  color: var(--bar-color);
}
.tile-label {
  flex: 1;
}
.tile-value {
  font-weight: 500;
}
.tile.low .tile-value {
  color: var(--low-color);
}
.tile-body {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 16px;
}
.bar,
.level {
  flex: 1;
  height: 6px;
  margin: 0;
  border-radius: 3px;
  background: linear-gradient(
    to right,
    var(--bar-color) var(--level),
    var(--divider-color) var(--level)
  );
}
.level {
  appearance: none;
  cursor: pointer;
}
.level::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--bar-color);
  border: 2px solid var(--card-background-color);
}
.level::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--bar-color);
  border: 2px solid var(--card-background-color);
}
.link {
  color: var(--primary-color);
  font-size: 0.875em;
  font-weight: 500;
}

/* Schedule */
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 40px;
}
.name {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  text-align: start;
}
.name ha-state-icon,
.name ha-icon {
  color: var(--state-icon-color);
}
.pill {
  padding: 3px 10px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--primary-color) 15%, transparent);
  color: var(--primary-color);
  font-size: 0.875em;
  font-weight: 500;
  white-space: nowrap;
}
.action {
  padding: 4px 14px;
  border-radius: 16px;
  border: 1px solid var(--divider-color);
}
.meals {
  margin: -4px 0 0 9px;
  padding-left: 20px;
  border-left: 2px solid var(--divider-color);
}
.meal.off > :not(ha-switch) {
  opacity: 0.5;
}
.days {
  flex: 1;
  font-size: 0.875em;
  color: var(--secondary-text-color);
}

/* Today */
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}
.stat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--secondary-background-color);
  text-align: start;
}
.stat ha-state-icon {
  color: var(--state-icon-color);
}
.stat-text {
  display: grid;
  min-width: 0;
}
.stat-value {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.stat-label {
  font-size: 0.75em;
  color: var(--secondary-text-color);
}

/* Events */
.timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}
.event {
  position: relative;
  display: grid;
  grid-template-columns: 3.2em 24px 1fr;
  align-items: center;
  gap: 10px;
  min-height: 34px;
}
/* The rail joining one dot to the next */
.event:not(:last-child)::before {
  content: "";
  position: absolute;
  left: calc(3.2em + 10px + 11px);
  top: 50%;
  height: 100%;
  border-left: 2px dotted var(--divider-color);
}
.time {
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
}
.dot {
  position: relative;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  --mdc-icon-size: 14px;
}
.dot.feed {
  background: color-mix(in srgb, var(--primary-color) 18%, var(--card-background-color));
  color: var(--primary-color);
}
.dot.eat {
  background: color-mix(in srgb, var(--eat-color) 18%, var(--card-background-color));
  color: var(--eat-color);
}
.empty {
  color: var(--secondary-text-color);
}

input,
select {
  padding: 4px 8px;
  border: 1px solid var(--divider-color);
  border-radius: 6px;
  background: var(--card-background-color);
  color: var(--primary-text-color);
  font: inherit;
  color-scheme: light dark;
}
input[type="number"] {
  width: 3.5em;
}
.unit {
  min-width: 1.5em;
  color: var(--secondary-text-color);
}
`;var J=["feed","supplies","lid","schedule","today","events","settings"],Lt={feed:"Manual feed",supplies:"Food and desiccant",lid:"Lid (SF35)",schedule:"Schedule",today:"Today's stats",events:"Today's events",settings:"Settings"},ft=["feed","supplies","schedule"],vt="mdi:paw",Rt=30,Ut=20,Ht=7,It=["online","lid","battery_level"],Dt=new Set(["online","lid"]),$t={today_portions:"Portions dispensed",today_food_dispensed:"Food dispensed",eating_count:"Meals",eating_duration:"Eating time",left_eating_count:"Left meals",left_eating_duration:"Left eating time",right_eating_count:"Right meals",right_eating_duration:"Right eating time",last_meal_duration:"Last meal",last_scheduled_feed:"Last scheduled feed",last_manual_feed:"Last manual feed"},jt=5,zt={"1_1":{icon:"mdi:calendar-clock",kind:"feed"},"1_2":{icon:"mdi:hand-pointing-down",kind:"feed"},"1_9":{icon:"mdi:alpha-l-circle",kind:"eat"},"1_10":{icon:"mdi:alpha-r-circle",kind:"eat"}},Ft={icon:"mdi:silverware-fork-knife",kind:"eat"},Bt=3e3,Wt=[["meal_call","Meal call"],["meal_call_sound","Meal call sound"],["button_lockout","Button lockout"],["lid_mode","Lid mode"],["lid_close_speed","Lid close speed"],["lid_close_delay","Lid close delay"],["grams_per_portion","Grams per portion"]],qt=["mon","tue","wed","thu","fri","sat","sun"],X=class extends v{static properties={hass:{attribute:!1},_config:{state:!0},_keys:{state:!0},_scheduleOpen:{state:!0},_confirming:{state:!0}};_resolvedFor;_confirmTimer;static getConfigForm(){return{schema:[{name:"device_id",required:!0,selector:{device:{integration:"hgsmart"}}},{name:"title",selector:{text:{}}},{name:"icon",selector:{icon:{placeholder:vt}}},{name:"sections",selector:{select:{multiple:!0,reorder:!0,options:J.map(t=>({value:t,label:Lt[t]}))}}},{name:"confirm_feed",selector:{boolean:{}}},{type:"expandable",name:"bowls",title:"Bowl names (two-bowl feeders)",schema:[{name:"left",selector:{text:{}}},{name:"right",selector:{text:{}}}]}],computeLabel:t=>({device_id:"Feeder",title:"Title",icon:"Icon",sections:"Sections",confirm_feed:"Tap Feed twice to feed",left:"Left bowl",right:"Right bowl"})[t.name],computeHelper:t=>t.name==="sections"?"Shown in this order, drag to rearrange. Left empty, the card shows the default ones":void 0}}static getStubConfig(t){return{device_id:Object.values(t.entities).find(s=>s.platform==="hgsmart"&&s.device_id)?.device_id??"",sections:[...ft]}}setConfig(t){if(!t.device_id)throw new Error("Select a feeder");let e=t.sections?.filter(s=>!J.includes(s));if(e?.length)throw new Error(`Unknown sections: ${e.join(", ")}. Use: ${J.join(", ")}`);this._config=t}willUpdate(){this.hass&&this._resolvedFor!==this._config.device_id&&(this._resolvedFor=this._config.device_id,this._keys=void 0,this._resolveKeys(this._config.device_id))}async _resolveKeys(t){let e=Object.values(this.hass.entities).filter(c=>c.device_id===t).map(c=>c.entity_id),s=await this.hass.callWS({type:"config/entity_registry/get_entries",entity_ids:e}),i=Object.values(s).find(c=>c?.unique_id.endsWith("_feed")),n=i?i.unique_id.slice(0,-4):"",r={};for(let[c,a]of Object.entries(s))a?.unique_id.startsWith(n)&&(r[a.unique_id.slice(n.length)]=c);this._resolvedFor===t&&(this._keys=r)}_state(t){let e=this._keys?.[t];return e?this.hass.states[e]:void 0}_call(t,e,s,i={}){this.hass.callService(t,e,{entity_id:this._keys[s],...i})}_moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:this._keys[t]},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return l;let t=this.hass.devices[this._config.device_id];if(!t)return d`<ha-card><div class="content">Feeder not found</div></ha-card>`;let e={feed:()=>this._feed(),supplies:()=>this._supplies(),schedule:()=>this._schedule(),today:()=>this._today(),events:()=>this._events(),lid:()=>this._lid(),settings:()=>this._settings()};return d`<ha-card>
      <div class="header">
        <div class="avatar"><ha-icon icon=${this._config.icon||vt}></ha-icon></div>
        <div class="heading">
          <div class="title">${this._config.title||(t.name_by_user??t.name)}</div>
          ${this._keys?this._status():l}
        </div>
      </div>
      ${this._keys?d`<div class="content">
            ${(this._config.sections?.length?this._config.sections:ft).map(s=>e[s]())}
          </div>`:l}
    </ha-card>`}_status(){let t=this._state("battery_charging")?.state==="on";return d`<div class="status">
      ${It.filter(e=>this._state(e)).map(e=>{let s=this._state(e),i=this.hass.formatEntityState(s),n=Dt.has(e);return d`<button
          class="chip ${n?"icon":""} ${e==="online"&&s.state!=="on"?"alert":""}"
          title="${s.attributes.friendly_name}: ${i}"
          aria-label="${s.attributes.friendly_name}: ${i}"
          @click=${()=>this._moreInfo(e)}
        >
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${n?l:i}
          ${e==="battery_level"&&t?d`<ha-icon icon="mdi:flash"></ha-icon>`:l}
        </button>`})}
      ${this._state("low_food")?.state==="on"?d`<button class="chip alert" @click=${()=>this._moreInfo("low_food")}>
            <ha-icon icon="mdi:bowl-outline"></ha-icon>
            Low food
          </button>`:l}
    </div>`}_row(t,e,s){let i=this._state(t);return i?d`<div class="row">
      <button class="name" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${i}></ha-state-icon>
        ${e}
      </button>
      ${s}
    </div>`:l}_supplies(){let t=this._state("set_food_remaining"),e=this._state("desiccant_expiry");if(!t&&!e)return l;let s=Number(e?.state);return d`<div class="supplies">
      ${t?this._tile("set_food_remaining","Food",Number(t.state)<Ut,d`<input
              type="range"
              class="level"
              min="0"
              max="100"
              aria-label="Food level"
              .value=${t.state}
              style="--level: ${Number(t.state)}%"
              @change=${i=>this._call("number","set_value","set_food_remaining",{value:i.target.value})}
            />`):l}
      ${e?this._tile("desiccant_expiry","Desiccant",s<=Ht,d`<div class="bar" style="--level: ${Math.min(100,s/Rt*100)}%"></div>
              <button class="link" @click=${()=>this._call("button","press","reset_desiccant")}>Reset</button>`):l}
    </div>`}_tile(t,e,s,i){let n=this._state(t);return d`<div class="tile ${s?"low":""}">
      <button class="tile-head" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${n}></ha-state-icon>
        <span class="tile-label">${e}</span>
        <span class="tile-value">${this.hass.formatEntityState(n)}</span>
      </button>
      <div class="tile-body">${i}</div>
    </div>`}_feed(){let t=this._state("manual_feed_portions");if(!t)return l;let e=Number(t.state),{min:s=1,max:i=9}=t.attributes,n=r=>this._call("number","set_value","manual_feed_portions",{value:r});return d`<div class="feed">
      <div class="stepper" role="group" aria-label="Portions">
        <button aria-label="Fewer portions" ?disabled=${e<=s} @click=${()=>n(e-1)}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <button class="count" @click=${()=>this._moreInfo("manual_feed_portions")}>
          <span class="count-value">${t.state}</span>
          ${e===1?"portion":"portions"}
        </button>
        <button aria-label="More portions" ?disabled=${e>=i} @click=${()=>n(e+1)}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      <button class="feed-button ${this._confirming?"confirming":""}" @click=${this._pressFeed}>
        <ha-icon icon="mdi:food"></ha-icon>
        ${this._confirming?"Tap to confirm":"Feed"}
      </button>
    </div>`}_pressFeed(){if(clearTimeout(this._confirmTimer),this._config.confirm_feed&&!this._confirming){this._confirming=!0,this._confirmTimer=window.setTimeout(()=>this._confirming=!1,Bt);return}this._confirming=!1,this._call("button","press","feed")}_schedule(){let t=Object.keys(this._keys).map(n=>/^schedule_(\d+)_time$/.exec(n)?.[1]).filter(n=>n!==void 0).sort((n,r)=>Number(n)-Number(r));if(!t.length)return l;let e=t.filter(n=>this._state(`schedule_${n}_enabled`)?.state==="on"),s=this._nextMeal(e),i=()=>this._scheduleOpen=!this._scheduleOpen;return d`<div class="row schedule">
        <button class="name" @click=${i}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>Schedule <span class="muted">· ${e.length} active</span></span>
        </button>
        ${s?d`<span class="pill">${s}</span>`:l}
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${i}>
          ${this._scheduleOpen?"Done":"Edit"}
        </button>
      </div>
      ${this._scheduleOpen?this._meals(t):l}`}_nextMeal(t){let e=new Date,s;for(let c of t){let a=this._state(`schedule_${c}_time`)?.state??"";if(!a.includes(":"))continue;let[p,u]=a.split(":").map(Number),h=this._state(`schedule_${c}_enabled`)?.attributes.days;for(let _=0;_<8;_++){let m=new Date(e.getFullYear(),e.getMonth(),e.getDate()+_,p,u);if(!(m<=e||h&&!h.includes(qt[(m.getDay()+6)%7]))){(!s||m<s)&&(s=m);break}}}if(!s)return;let i=s.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});if(s.toDateString()!==e.toDateString())return`${s.toLocaleDateString([],{weekday:"short"})} ${i}`;let n=Math.ceil((s.getTime()-e.getTime())/6e4),r=Math.floor(n/60);return`${i} \xB7 in ${r?`${r}h `:""}${n%60}m`}_meals(t){return d`<div class="meals">
      ${t.map(e=>{let s=this._state(`schedule_${e}_time`),i=this._state(`schedule_${e}_enabled`),n=this._state(`schedule_${e}_portions`),r=i?.attributes.days;return d`<div class="row meal ${i?.state==="on"?"":"off"}">
          <ha-switch
            .checked=${i?.state==="on"}
            @change=${()=>this._call("switch","toggle",`schedule_${e}_enabled`)}
          ></ha-switch>
          <input
            type="time"
            .value=${s?.state.includes(":")?s.state.slice(0,5):""}
            @change=${c=>this._call("time","set_value",`schedule_${e}_time`,{time:`${c.target.value}:00`})}
          />
          <span class="days">${r?.map(c=>c[0].toUpperCase()+c.slice(1)).join(" ")}</span>
          ${n?this._numberInput(`schedule_${e}_portions`,n):l}
        </div>`})}
    </div>`}_today(){let t=Object.keys($t).filter(e=>this._state(e));return t.length?d`<h3>Today</h3>
      <div class="stats">
        ${t.map(e=>d`<button class="stat" @click=${()=>this._moreInfo(e)}>
            <ha-state-icon .hass=${this.hass} .stateObj=${this._state(e)}></ha-state-icon>
            <span class="stat-text">
              <span class="stat-value">${this.hass.formatEntityState(this._state(e))}</span>
              <span class="stat-label">${this._statLabel(e)}</span>
            </span>
          </button>`)}
      </div>`:l}_events(){let t=this._state("today_events")?.attributes.events??[];return d`<h3>Events</h3>
      ${t.length?d`<ol class="timeline">
            ${t.slice(0,jt).map(e=>{let{icon:s,kind:i}=zt[e.event??""]??Ft;return d`<li class="event">
                <span class="time">${e.createTime?.split(" ").pop()}</span>
                <span class="dot ${i}"><ha-icon icon=${s}></ha-icon></span>
                <span>${e.eventDesc}</span>
              </li>`})}
          </ol>`:d`<div class="empty">Nothing yet today</div>`}`}_statLabel(t){let e=this._config.bowls??{};return $t[t].replace(/^(Left|Right)/,s=>s==="Left"?e.left||s:e.right||s)}_lid(){if(!this._keys.open_lid)return l;let t=this._state("lid");return this._row(t?"lid":"open_lid","Lid",d`${t?d`<span class="value">${this.hass.formatEntityState(t)}</span>`:l}
        <button class="action" @click=${()=>this._call("button","press","open_lid")}>Open</button>
        <button class="action" @click=${()=>this._call("button","press","close_lid")}>Close</button>`)}_settings(){let t=Wt.filter(([e])=>this._state(e));return t.length?d`<h3>Settings</h3>
      ${t.map(([e,s])=>this._row(e,s,this._control(e,this._state(e))))}`:l}_control(t,e){switch(e.entity_id.split(".")[0]){case"switch":return d`<ha-switch
          .checked=${e.state==="on"}
          @change=${()=>this._call("switch","toggle",t)}
        ></ha-switch>`;case"select":return d`<select
          @change=${s=>this._call("select","select_option",t,{option:s.target.value})}
        >
          ${(e.attributes.options??[]).map(s=>d`<option .value=${s} ?selected=${s===e.state}>${s}</option>`)}
        </select>`;case"number":return d`${this._numberInput(t,e)}
          ${e.attributes.unit_of_measurement?d`<span class="unit">${e.attributes.unit_of_measurement}</span>`:l}`;default:return d`<span class="value">${this.hass.formatEntityState(e)}</span>`}}_numberInput(t,e){let{min:s,max:i,step:n}=e.attributes;return d`<input
      type="number"
      .value=${e.state}
      min=${s}
      max=${i}
      step=${n}
      @change=${r=>this._call("number","set_value",t,{value:r.target.value})}
    />`}static styles=R(gt)};customElements.define("hgsmart-feeder-card",X);(window.customCards??=[]).push({type:"hgsmart-feeder-card",name:"HGSmart Pet Feeder",description:"Status, manual feeding and schedule for an HGSmart feeder",preview:!0});
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
