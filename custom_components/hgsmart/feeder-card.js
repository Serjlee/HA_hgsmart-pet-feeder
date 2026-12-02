var R=globalThis,H=R.ShadowRoot&&(R.ShadyCSS===void 0||R.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,tt=Symbol(),Q=new WeakMap,U=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==tt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(H&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Q.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Q.set(e,t))}return t}toString(){return this.cssText}},M=r=>new U(typeof r=="string"?r:r+"",void 0,tt);var et=(r,t)=>{if(H)r.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=R.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,r.appendChild(s)}},D=H?r=>r:r=>r instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return M(e)})(r):r;var{is:vt,defineProperty:yt,getOwnPropertyDescriptor:bt,getOwnPropertyNames:At,getOwnPropertySymbols:St,getPrototypeOf:xt}=Object,L=globalThis,st=L.trustedTypes,Et=st?st.emptyScript:"",wt=L.reactiveElementPolyfillSupport,E=(r,t)=>r,j={toAttribute(r,t){switch(t){case Boolean:r=r?Et:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,t){let e=r;switch(t){case Boolean:e=r!==null;break;case Number:e=r===null?null:Number(r);break;case Object:case Array:try{e=JSON.parse(r)}catch{e=null}}return e}},nt=(r,t)=>!vt(r,t),it={attribute:!0,type:String,converter:j,reflect:!1,useDefault:!1,hasChanged:nt};Symbol.metadata??=Symbol("metadata"),L.litPropertyMetadata??=new WeakMap;var m=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=it){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&yt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:n}=bt(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let c=i?.call(this);n?.call(this,o),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??it}static _$Ei(){if(this.hasOwnProperty(E("elementProperties")))return;let t=xt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(E("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(E("properties"))){let e=this.properties,s=[...At(e),...St(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(D(i))}else t!==void 0&&e.push(D(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return et(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:j).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(i):this.setAttribute(i,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let n=s.getPropertyOptions(i),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:j;this._$Em=i;let c=o.fromAttribute(e,n.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,n){if(t!==void 0){let o=this.constructor;if(i===!1&&(n=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??nt)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:n},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),n!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,n]of this._$Ep)this[i]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,n]of s){let{wrapped:o}=n,c=this[i];o!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,n,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};m.elementStyles=[],m.shadowRootOptions={mode:"open"},m[E("elementProperties")]=new Map,m[E("finalized")]=new Map,wt?.({ReactiveElement:m}),(L.reactiveElementVersions??=[]).push("2.1.2");var K=globalThis,rt=r=>r,N=K.trustedTypes,ot=N?N.createPolicy("lit-html",{createHTML:r=>r}):void 0,pt="$lit$",g=`lit$${Math.random().toFixed(9).slice(2)}$`,ut="?"+g,Ct=`<${ut}>`,b=document,C=()=>b.createComment(""),T=r=>r===null||typeof r!="object"&&typeof r!="function",Y=Array.isArray,Tt=r=>Y(r)||typeof r?.[Symbol.iterator]=="function",z=`[ 	
\f\r]`,w=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,at=/-->/g,ct=/>/g,v=RegExp(`>|${z}(?:([^\\s"'>=/]+)(${z}*=${z}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),lt=/'/g,ht=/"/g,_t=/^(?:script|style|textarea|title)$/i,J=r=>(t,...e)=>({_$litType$:r,strings:t,values:e}),d=J(1),qt=J(2),Wt=J(3),A=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),dt=new WeakMap,y=b.createTreeWalker(b,129);function mt(r,t){if(!Y(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return ot!==void 0?ot.createHTML(t):t}var Ot=(r,t)=>{let e=r.length-1,s=[],i,n=t===2?"<svg>":t===3?"<math>":"",o=w;for(let c=0;c<e;c++){let a=r[c],p,u,h=-1,_=0;for(;_<a.length&&(o.lastIndex=_,u=o.exec(a),u!==null);)_=o.lastIndex,o===w?u[1]==="!--"?o=at:u[1]!==void 0?o=ct:u[2]!==void 0?(_t.test(u[2])&&(i=RegExp("</"+u[2],"g")),o=v):u[3]!==void 0&&(o=v):o===v?u[0]===">"?(o=i??w,h=-1):u[1]===void 0?h=-2:(h=o.lastIndex-u[2].length,p=u[1],o=u[3]===void 0?v:u[3]==='"'?ht:lt):o===ht||o===lt?o=v:o===at||o===ct?o=w:(o=v,i=void 0);let f=o===v&&r[c+1].startsWith("/>")?" ":"";n+=o===w?a+Ct:h>=0?(s.push(p),a.slice(0,h)+pt+a.slice(h)+g+f):a+g+(h===-2?c:f)}return[mt(r,n+(r[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},O=class r{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let n=0,o=0,c=t.length-1,a=this.parts,[p,u]=Ot(t,e);if(this.el=r.createElement(p,s),y.currentNode=this.el.content,e===2||e===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=y.nextNode())!==null&&a.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(pt)){let _=u[o++],f=i.getAttribute(h).split(g),P=/([.?@])?(.*)/.exec(_);a.push({type:1,index:n,name:P[2],strings:f,ctor:P[1]==="."?F:P[1]==="?"?q:P[1]==="@"?W:x}),i.removeAttribute(h)}else h.startsWith(g)&&(a.push({type:6,index:n}),i.removeAttribute(h));if(_t.test(i.tagName)){let h=i.textContent.split(g),_=h.length-1;if(_>0){i.textContent=N?N.emptyScript:"";for(let f=0;f<_;f++)i.append(h[f],C()),y.nextNode(),a.push({type:2,index:++n});i.append(h[_],C())}}}else if(i.nodeType===8)if(i.data===ut)a.push({type:2,index:n});else{let h=-1;for(;(h=i.data.indexOf(g,h+1))!==-1;)a.push({type:7,index:n}),h+=g.length-1}n++}}static createElement(t,e){let s=b.createElement("template");return s.innerHTML=t,s}};function S(r,t,e=r,s){if(t===A)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,n=T(t)?void 0:t._$litDirective$;return i?.constructor!==n&&(i?._$AO?.(!1),n===void 0?i=void 0:(i=new n(r),i._$AT(r,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=S(r,i._$AS(r,t.values),i,s)),t}var B=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??b).importNode(e,!0);y.currentNode=i;let n=y.nextNode(),o=0,c=0,a=s[0];for(;a!==void 0;){if(o===a.index){let p;a.type===2?p=new k(n,n.nextSibling,this,t):a.type===1?p=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(p=new V(n,this,t)),this._$AV.push(p),a=s[++c]}o!==a?.index&&(n=y.nextNode(),o++)}return y.currentNode=b,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},k=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=S(this,t,e),T(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==A&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Tt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&T(this._$AH)?this._$AA.nextSibling.data=t:this.T(b.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=O.createElement(mt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let n=new B(i,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(t){let e=dt.get(t.strings);return e===void 0&&dt.set(t.strings,e=new O(t)),e}k(t){Y(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let n of t)i===e.length?e.push(s=new r(this.O(C()),this.O(C()),this,this.options)):s=e[i],s._$AI(n),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=rt(t).nextSibling;rt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},x=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,n){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let n=this.strings,o=!1;if(n===void 0)t=S(this,t,e,0),o=!T(t)||t!==this._$AH&&t!==A,o&&(this._$AH=t);else{let c=t,a,p;for(t=n[0],a=0;a<n.length-1;a++)p=S(this,c[s+a],e,a),p===A&&(p=this._$AH[a]),o||=!T(p)||p!==this._$AH[a],p===l?t=l:t!==l&&(t+=(p??"")+n[a+1]),this._$AH[a]=p}o&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},F=class extends x{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},q=class extends x{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},W=class extends x{constructor(t,e,s,i,n){super(t,e,s,i,n),this.type=5}_$AI(t,e=this){if((t=S(this,t,e,0)??l)===A)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},V=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){S(this,t)}};var kt=K.litHtmlPolyfillSupport;kt?.(O,k),(K.litHtmlVersions??=[]).push("3.3.3");var ft=(r,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let n=e?.renderBefore??null;s._$litPart$=i=new k(t.insertBefore(C(),n),n,void 0,e??{})}return i._$AI(r),i};var G=globalThis,$=class extends m{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=ft(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return A}};$._$litElement$=!0,$.finalized=!0,G.litElementHydrateSupport?.({LitElement:$});var Pt=G.litElementPolyfillSupport;Pt?.({LitElement:$});(G.litElementVersions??=[]).push("4.2.2");var gt=`:host {
  --mdc-icon-size: 20px;
}
button {
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 16px 16px 8px;
}
.title {
  font-size: 1.25em;
  font-weight: 500;
}
.content {
  padding: 0 16px 16px;
}
h3 {
  margin: 16px 0 4px;
  font-size: 0.875em;
  font-weight: 500;
  color: var(--secondary-text-color);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px;
  border-radius: 14px;
  background: var(--secondary-background-color);
  font-size: 0.875em;
  --mdc-icon-size: 16px;
}
.chip.icon {
  padding: 4px;
}
.chip.alert {
  color: var(--error-color, #db4437);
}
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
  text-align: start;
}
.name ha-state-icon {
  color: var(--state-icon-color);
}
.value {
  color: var(--secondary-text-color);
  min-width: 3.5em;
  text-align: end;
}
.meals {
  margin: 0 0 8px 32px;
  padding-left: 12px;
  border-left: 2px solid var(--divider-color);
}
.name ha-icon {
  color: var(--state-icon-color);
}
.meal.off > :not(ha-switch) {
  opacity: 0.5;
}
.days {
  flex: 1;
  font-size: 0.875em;
  color: var(--secondary-text-color);
}
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 8px;
  margin-bottom: 8px;
}
.stat {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--secondary-background-color);
  text-align: start;
}
.stat-value {
  font-weight: 500;
}
.stat-label {
  font-size: 0.75em;
  color: var(--secondary-text-color);
}
.event {
  display: flex;
  gap: 12px;
  padding: 2px 0;
}
.event.empty {
  color: var(--secondary-text-color);
}
.time {
  color: var(--secondary-text-color);
  font-variant-numeric: tabular-nums;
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
input[type="range"] {
  flex: 1;
  max-width: 140px;
  padding: 0;
  border: none;
  accent-color: var(--primary-color);
}
.action {
  padding: 4px 14px;
  border-radius: 16px;
  border: 1px solid var(--divider-color);
}
.action.primary {
  border-color: transparent;
  background: var(--primary-color);
  color: var(--text-primary-color);
}
`;var X=["feed","supplies","schedule","today","events","settings"],Ut={feed:"Manual feed",supplies:"Food and desiccant",schedule:"Schedule",today:"Today's stats",events:"Today's events",settings:"Settings"},I={compact:["feed","supplies","schedule"],normal:["feed","supplies","schedule","today","events"],extended:["feed","supplies","schedule","today","events","settings"]},Ht=["online","lid","battery_level"],Mt=new Set(["online","lid"]),$t={eating_count:"Meals",eating_duration:"Eating time",left_eating_count:"Left meals",left_eating_duration:"Left eating time",right_eating_count:"Right meals",right_eating_duration:"Right eating time",last_meal_duration:"Last meal",last_scheduled_feed:"Last scheduled feed",last_manual_feed:"Last manual feed"},Lt=5,Nt=3e3,It=["mon","tue","wed","thu","fri","sat","sun"],Z=class extends ${static properties={hass:{attribute:!1},_config:{state:!0},_keys:{state:!0},_scheduleOpen:{state:!0},_confirming:{state:!0}};_resolvedFor;_confirmTimer;static getConfigForm(){return{schema:[{name:"device_id",required:!0,selector:{device:{integration:"hgsmart"}}},{name:"title",selector:{text:{}}},{name:"preset",selector:{select:{mode:"dropdown",options:Object.keys(I).map(t=>({value:t,label:t[0].toUpperCase()+t.slice(1)}))}}},{name:"sections",selector:{select:{multiple:!0,reorder:!0,options:X.map(t=>({value:t,label:Ut[t]}))}}},{name:"confirm_feed",selector:{boolean:{}}},{type:"expandable",name:"bowls",title:"Bowl names (two-bowl feeders)",schema:[{name:"left",selector:{text:{}}},{name:"right",selector:{text:{}}}]}],computeLabel:t=>({device_id:"Feeder",title:"Title",preset:"Layout",sections:"Sections",confirm_feed:"Tap Feed twice to feed",left:"Left bowl",right:"Right bowl"})[t.name],computeHelper:t=>t.name==="sections"?"Replaces the layout's sections, in this order. Leave empty to follow the layout":void 0}}static getStubConfig(t){return{device_id:Object.values(t.entities).find(s=>s.platform==="hgsmart"&&s.device_id)?.device_id??""}}setConfig(t){if(!t.device_id)throw new Error("Select a feeder");if(t.preset&&!(t.preset in I))throw new Error(`preset must be one of: ${Object.keys(I).join(", ")}`);let e=t.sections?.filter(s=>!X.includes(s));if(e?.length)throw new Error(`Unknown sections: ${e.join(", ")}. Use: ${X.join(", ")}`);this._config=t}willUpdate(){this.hass&&this._resolvedFor!==this._config.device_id&&(this._resolvedFor=this._config.device_id,this._keys=void 0,this._resolveKeys(this._config.device_id))}async _resolveKeys(t){let e=Object.values(this.hass.entities).filter(c=>c.device_id===t).map(c=>c.entity_id),s=await this.hass.callWS({type:"config/entity_registry/get_entries",entity_ids:e}),i=Object.values(s).find(c=>c?.unique_id.endsWith("_feed")),n=i?i.unique_id.slice(0,-4):"",o={};for(let[c,a]of Object.entries(s))a?.unique_id.startsWith(n)&&(o[a.unique_id.slice(n.length)]=c);this._resolvedFor===t&&(this._keys=o)}_state(t){let e=this._keys?.[t];return e?this.hass.states[e]:void 0}_call(t,e,s,i={}){this.hass.callService(t,e,{entity_id:this._keys[s],...i})}_moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:this._keys[t]},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return l;let t=this.hass.devices[this._config.device_id];if(!t)return d`<ha-card><div class="content">Feeder not found</div></ha-card>`;let e=this._config.preset??"normal",s={feed:()=>this._feed(),supplies:()=>this._supplies(),schedule:()=>this._schedule(),today:()=>this._today(),events:()=>this._events(e==="extended"?1/0:Lt),settings:()=>this._settings()};return d`<ha-card>
      <div class="header">
        <span class="title">${this._config.title||(t.name_by_user??t.name)}</span>
        ${this._keys?this._status():l}
      </div>
      ${this._keys?d`<div class="content">
            ${(this._config.sections?.length?this._config.sections:I[e]).map(i=>s[i]())}
          </div>`:l}
    </ha-card>`}_status(){let t=this._state("battery_charging")?.state==="on";return d`<div class="chips">
      ${Ht.filter(e=>this._state(e)).map(e=>{let s=this._state(e),i=this.hass.formatEntityState(s),n=Mt.has(e);return d`<button
          class="chip ${n?"icon":""} ${e==="online"&&s.state!=="on"?"alert":""}"
          title="${s.attributes.friendly_name}: ${i}"
          aria-label="${s.attributes.friendly_name}: ${i}"
          @click=${()=>this._moreInfo(e)}
        >
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${n?l:i}
          ${e==="battery_level"&&t?d`<ha-icon icon="mdi:flash"></ha-icon>`:l}
        </button>`})}
    </div>`}_row(t,e,s){let i=this._state(t);return i?d`<div class="row">
      <button class="name" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${i}></ha-state-icon>
        ${e}
      </button>
      ${s}
    </div>`:l}_supplies(){let t=this._state("set_food_remaining"),e=this._state("desiccant_expiry");return d`
      ${t?this._row("set_food_remaining","Food",d`<input
                type="range"
                min="0"
                max="100"
                .value=${t.state}
                @change=${s=>this._call("number","set_value","set_food_remaining",{value:s.target.value})}
              />
              <span class="value">${this.hass.formatEntityState(t)}</span>`):l}
      ${e?this._row("desiccant_expiry","Desiccant",d`<span class="value">${this.hass.formatEntityState(e)}</span>
              <button class="action" @click=${()=>this._call("button","press","reset_desiccant")}>
                Reset
              </button>`):l}
    `}_feed(){let t=this._state("manual_feed_portions");return t?this._row("manual_feed_portions","Portions",d`${this._numberInput("manual_feed_portions",t)}
        <button class="action primary" @click=${this._pressFeed}>
          ${this._confirming?"Confirm":"Feed"}
        </button>`):l}_pressFeed(){if(clearTimeout(this._confirmTimer),this._config.confirm_feed&&!this._confirming){this._confirming=!0,this._confirmTimer=window.setTimeout(()=>this._confirming=!1,Nt);return}this._confirming=!1,this._call("button","press","feed")}_schedule(){let t=Object.keys(this._keys).map(n=>/^schedule_(\d+)_time$/.exec(n)?.[1]).filter(n=>n!==void 0).sort((n,o)=>Number(n)-Number(o));if(!t.length)return l;let e=t.filter(n=>this._state(`schedule_${n}_enabled`)?.state==="on"),s=this._nextMeal(e),i=()=>this._scheduleOpen=!this._scheduleOpen;return d`<div class="row">
        <button class="name" @click=${i}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          Schedule
        </button>
        <span class="value">${e.length} active${s?` \xB7 next ${s}`:""}</span>
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${i}>
          ${this._scheduleOpen?"Done":"Edit"}
        </button>
      </div>
      ${this._scheduleOpen?this._meals(t):l}`}_nextMeal(t){let e=new Date,s;for(let n of t){let o=this._state(`schedule_${n}_time`)?.state??"";if(!o.includes(":"))continue;let[c,a]=o.split(":").map(Number),p=this._state(`schedule_${n}_enabled`)?.attributes.days;for(let u=0;u<8;u++){let h=new Date(e.getFullYear(),e.getMonth(),e.getDate()+u,c,a);if(!(h<=e||p&&!p.includes(It[(h.getDay()+6)%7]))){(!s||h<s)&&(s=h);break}}}if(!s)return;let i=s.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});return s.toDateString()===e.toDateString()?i:`${s.toLocaleDateString([],{weekday:"short"})} ${i}`}_meals(t){return d`<div class="meals">
      ${t.map(e=>{let s=this._state(`schedule_${e}_time`),i=this._state(`schedule_${e}_enabled`),n=this._state(`schedule_${e}_portions`),o=i?.attributes.days;return d`<div class="row meal ${i?.state==="on"?"":"off"}">
          <ha-switch
            .checked=${i?.state==="on"}
            @change=${()=>this._call("switch","toggle",`schedule_${e}_enabled`)}
          ></ha-switch>
          <input
            type="time"
            .value=${s?.state.includes(":")?s.state.slice(0,5):""}
            @change=${c=>this._call("time","set_value",`schedule_${e}_time`,{time:`${c.target.value}:00`})}
          />
          <span class="days">${o?.map(c=>c[0].toUpperCase()+c.slice(1)).join(" ")}</span>
          ${n?this._numberInput(`schedule_${e}_portions`,n):l}
        </div>`})}
    </div>`}_today(){let t=Object.keys($t).filter(e=>this._state(e));return t.length?d`<h3>Today</h3>
      <div class="stats">
        ${t.map(e=>d`<button class="stat" @click=${()=>this._moreInfo(e)}>
            <span class="stat-value">${this.hass.formatEntityState(this._state(e))}</span>
            <span class="stat-label">${this._statLabel(e)}</span>
          </button>`)}
      </div>`:l}_events(t){let e=this._state("today_events")?.attributes.events??[];return d`<h3>Events</h3>
      ${e.length?e.slice(0,t).map(s=>d`<div class="event">
              <span class="time">${s.createTime?.split(" ").pop()}</span>${s.eventDesc}
            </div>`):d`<div class="event empty">Nothing yet today</div>`}`}_statLabel(t){let e=this._config.bowls??{};return $t[t].replace(/^(Left|Right)/,s=>s==="Left"?e.left||s:e.right||s)}_settings(){let t=this._state("button_lockout"),e=this._state("meal_call_sound");return!t&&!e?l:d`<h3>Settings</h3>
      ${this._row("button_lockout","Button lockout",d`<ha-switch
          .checked=${t?.state==="on"}
          @change=${()=>this._call("switch","toggle","button_lockout")}
        ></ha-switch>`)}
      ${this._row("meal_call_sound","Meal call",d`<select
          @change=${s=>this._call("select","select_option","meal_call_sound",{option:s.target.value})}
        >
          ${(e?.attributes.options??[]).map(s=>d`<option .value=${s} ?selected=${s===e?.state}>${s}</option>`)}
        </select>`)}`}_numberInput(t,e){let{min:s,max:i,step:n}=e.attributes;return d`<input
      type="number"
      .value=${e.state}
      min=${s}
      max=${i}
      step=${n}
      @change=${o=>this._call("number","set_value",t,{value:o.target.value})}
    />`}static styles=M(gt)};customElements.define("hgsmart-feeder-card",Z);(window.customCards??=[]).push({type:"hgsmart-feeder-card",name:"HGSmart Pet Feeder",description:"Status, manual feeding and schedule for an HGSmart feeder",preview:!0});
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
