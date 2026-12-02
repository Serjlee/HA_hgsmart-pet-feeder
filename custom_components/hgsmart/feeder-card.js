var H=globalThis,O=H.ShadowRoot&&(H.ShadyCSS===void 0||H.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Q=Symbol(),Z=new WeakMap,U=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==Q)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(O&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Z.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Z.set(e,t))}return t}toString(){return this.cssText}},M=n=>new U(typeof n=="string"?n:n+"",void 0,Q);var tt=(n,t)=>{if(O)n.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=H.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,n.appendChild(s)}},I=O?n=>n:n=>n instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return M(e)})(n):n;var{is:$t,defineProperty:vt,getOwnPropertyDescriptor:yt,getOwnPropertyNames:bt,getOwnPropertySymbols:At,getPrototypeOf:xt}=Object,N=globalThis,et=N.trustedTypes,Et=et?et.emptyScript:"",St=N.reactiveElementPolyfillSupport,S=(n,t)=>n,D={toAttribute(n,t){switch(t){case Boolean:n=n?Et:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,t){let e=n;switch(t){case Boolean:e=n!==null;break;case Number:e=n===null?null:Number(n);break;case Object:case Array:try{e=JSON.parse(n)}catch{e=null}}return e}},it=(n,t)=>!$t(n,t),st={attribute:!0,type:String,converter:D,reflect:!1,useDefault:!1,hasChanged:it};Symbol.metadata??=Symbol("metadata"),N.litPropertyMetadata??=new WeakMap;var m=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=st){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&vt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:r}=yt(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:i,set(o){let c=i?.call(this);r?.call(this,o),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??st}static _$Ei(){if(this.hasOwnProperty(S("elementProperties")))return;let t=xt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(S("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(S("properties"))){let e=this.properties,s=[...bt(e),...At(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(I(i))}else t!==void 0&&e.push(I(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return tt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let r=(s.converter?.toAttribute!==void 0?s.converter:D).toAttribute(e,s.type);this._$Em=t,r==null?this.removeAttribute(i):this.setAttribute(i,r),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let r=s.getPropertyOptions(i),o=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:D;this._$Em=i;let c=o.fromAttribute(e,r.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,r){if(t!==void 0){let o=this.constructor;if(i===!1&&(r=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??it)(r,e)||s.useDefault&&s.reflect&&r===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:r},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),r!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,r]of this._$Ep)this[i]=r;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,r]of s){let{wrapped:o}=r,c=this[i];o!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,r,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};m.elementStyles=[],m.shadowRootOptions={mode:"open"},m[S("elementProperties")]=new Map,m[S("finalized")]=new Map,St?.({ReactiveElement:m}),(N.reactiveElementVersions??=[]).push("2.1.2");var K=globalThis,nt=n=>n,L=K.trustedTypes,rt=L?L.createPolicy("lit-html",{createHTML:n=>n}):void 0,dt="$lit$",g=`lit$${Math.random().toFixed(9).slice(2)}$`,pt="?"+g,wt=`<${pt}>`,b=document,C=()=>b.createComment(""),P=n=>n===null||typeof n!="object"&&typeof n!="function",J=Array.isArray,Ct=n=>J(n)||typeof n?.[Symbol.iterator]=="function",z=`[ 	
\f\r]`,w=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ot=/-->/g,at=/>/g,v=RegExp(`>|${z}(?:([^\\s"'>=/]+)(${z}*=${z}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ct=/'/g,ht=/"/g,ut=/^(?:script|style|textarea|title)$/i,G=n=>(t,...e)=>({_$litType$:n,strings:t,values:e}),d=G(1),It=G(2),Dt=G(3),A=Symbol.for("lit-noChange"),h=Symbol.for("lit-nothing"),lt=new WeakMap,y=b.createTreeWalker(b,129);function _t(n,t){if(!J(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return rt!==void 0?rt.createHTML(t):t}var Pt=(n,t)=>{let e=n.length-1,s=[],i,r=t===2?"<svg>":t===3?"<math>":"",o=w;for(let c=0;c<e;c++){let a=n[c],p,u,l=-1,_=0;for(;_<a.length&&(o.lastIndex=_,u=o.exec(a),u!==null);)_=o.lastIndex,o===w?u[1]==="!--"?o=ot:u[1]!==void 0?o=at:u[2]!==void 0?(ut.test(u[2])&&(i=RegExp("</"+u[2],"g")),o=v):u[3]!==void 0&&(o=v):o===v?u[0]===">"?(o=i??w,l=-1):u[1]===void 0?l=-2:(l=o.lastIndex-u[2].length,p=u[1],o=u[3]===void 0?v:u[3]==='"'?ht:ct):o===ht||o===ct?o=v:o===ot||o===at?o=w:(o=v,i=void 0);let f=o===v&&n[c+1].startsWith("/>")?" ":"";r+=o===w?a+wt:l>=0?(s.push(p),a.slice(0,l)+dt+a.slice(l)+g+f):a+g+(l===-2?c:f)}return[_t(n,r+(n[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},k=class n{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let r=0,o=0,c=t.length-1,a=this.parts,[p,u]=Pt(t,e);if(this.el=n.createElement(p,s),y.currentNode=this.el.content,e===2||e===3){let l=this.el.content.firstChild;l.replaceWith(...l.childNodes)}for(;(i=y.nextNode())!==null&&a.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let l of i.getAttributeNames())if(l.endsWith(dt)){let _=u[o++],f=i.getAttribute(l).split(g),R=/([.?@])?(.*)/.exec(_);a.push({type:1,index:r,name:R[2],strings:f,ctor:R[1]==="."?q:R[1]==="?"?W:R[1]==="@"?F:E}),i.removeAttribute(l)}else l.startsWith(g)&&(a.push({type:6,index:r}),i.removeAttribute(l));if(ut.test(i.tagName)){let l=i.textContent.split(g),_=l.length-1;if(_>0){i.textContent=L?L.emptyScript:"";for(let f=0;f<_;f++)i.append(l[f],C()),y.nextNode(),a.push({type:2,index:++r});i.append(l[_],C())}}}else if(i.nodeType===8)if(i.data===pt)a.push({type:2,index:r});else{let l=-1;for(;(l=i.data.indexOf(g,l+1))!==-1;)a.push({type:7,index:r}),l+=g.length-1}r++}}static createElement(t,e){let s=b.createElement("template");return s.innerHTML=t,s}};function x(n,t,e=n,s){if(t===A)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,r=P(t)?void 0:t._$litDirective$;return i?.constructor!==r&&(i?._$AO?.(!1),r===void 0?i=void 0:(i=new r(n),i._$AT(n,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=x(n,i._$AS(n,t.values),i,s)),t}var B=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??b).importNode(e,!0);y.currentNode=i;let r=y.nextNode(),o=0,c=0,a=s[0];for(;a!==void 0;){if(o===a.index){let p;a.type===2?p=new T(r,r.nextSibling,this,t):a.type===1?p=new a.ctor(r,a.name,a.strings,this,t):a.type===6&&(p=new V(r,this,t)),this._$AV.push(p),a=s[++c]}o!==a?.index&&(r=y.nextNode(),o++)}return y.currentNode=b,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},T=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=h,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=x(this,t,e),P(t)?t===h||t==null||t===""?(this._$AH!==h&&this._$AR(),this._$AH=h):t!==this._$AH&&t!==A&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Ct(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==h&&P(this._$AH)?this._$AA.nextSibling.data=t:this.T(b.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=k.createElement(_t(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let r=new B(i,this),o=r.u(this.options);r.p(e),this.T(o),this._$AH=r}}_$AC(t){let e=lt.get(t.strings);return e===void 0&&lt.set(t.strings,e=new k(t)),e}k(t){J(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let r of t)i===e.length?e.push(s=new n(this.O(C()),this.O(C()),this,this.options)):s=e[i],s._$AI(r),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=nt(t).nextSibling;nt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},E=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,r){this.type=1,this._$AH=h,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=r,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=h}_$AI(t,e=this,s,i){let r=this.strings,o=!1;if(r===void 0)t=x(this,t,e,0),o=!P(t)||t!==this._$AH&&t!==A,o&&(this._$AH=t);else{let c=t,a,p;for(t=r[0],a=0;a<r.length-1;a++)p=x(this,c[s+a],e,a),p===A&&(p=this._$AH[a]),o||=!P(p)||p!==this._$AH[a],p===h?t=h:t!==h&&(t+=(p??"")+r[a+1]),this._$AH[a]=p}o&&!i&&this.j(t)}j(t){t===h?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},q=class extends E{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===h?void 0:t}},W=class extends E{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==h)}},F=class extends E{constructor(t,e,s,i,r){super(t,e,s,i,r),this.type=5}_$AI(t,e=this){if((t=x(this,t,e,0)??h)===A)return;let s=this._$AH,i=t===h&&s!==h||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,r=t!==h&&(s===h||i);i&&this.element.removeEventListener(this.name,this,s),r&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},V=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){x(this,t)}};var kt=K.litHtmlPolyfillSupport;kt?.(k,T),(K.litHtmlVersions??=[]).push("3.3.3");var mt=(n,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let r=e?.renderBefore??null;s._$litPart$=i=new T(t.insertBefore(C(),r),r,void 0,e??{})}return i._$AI(n),i};var X=globalThis,$=class extends m{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=mt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return A}};$._$litElement$=!0,$.finalized=!0,X.litElementHydrateSupport?.({LitElement:$});var Tt=X.litElementPolyfillSupport;Tt?.({LitElement:$});(X.litElementVersions??=[]).push("4.2.2");var ft=`:host {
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
`;var j=["compact","normal","extended"],Ht=["online","battery_level","lid"],gt={eating_count:"Meals",eating_duration:"Eating time",left_eating_count:"Left meals",left_eating_duration:"Left eating time",right_eating_count:"Right meals",right_eating_duration:"Right eating time",last_meal_duration:"Last meal",last_scheduled_feed:"Last scheduled feed",last_manual_feed:"Last manual feed"},Ut=5,Y=class extends ${static properties={hass:{attribute:!1},_config:{state:!0},_keys:{state:!0}};_resolvedFor;static getConfigForm(){return{schema:[{name:"device_id",required:!0,selector:{device:{integration:"hgsmart"}}},{name:"preset",selector:{select:{mode:"dropdown",options:j.map(t=>({value:t,label:t[0].toUpperCase()+t.slice(1)}))}}}],computeLabel:t=>({device_id:"Feeder",preset:"Layout"})[t.name]}}static getStubConfig(t){return{device_id:Object.values(t.entities).find(s=>s.platform==="hgsmart"&&s.device_id)?.device_id??""}}setConfig(t){if(!t.device_id)throw new Error("Select a feeder");if(t.preset&&!j.includes(t.preset))throw new Error(`preset must be one of: ${j.join(", ")}`);this._config=t}willUpdate(){this.hass&&this._resolvedFor!==this._config.device_id&&(this._resolvedFor=this._config.device_id,this._keys=void 0,this._resolveKeys(this._config.device_id))}async _resolveKeys(t){let e=Object.values(this.hass.entities).filter(c=>c.device_id===t).map(c=>c.entity_id),s=await this.hass.callWS({type:"config/entity_registry/get_entries",entity_ids:e}),i=Object.values(s).find(c=>c?.unique_id.endsWith("_feed")),r=i?i.unique_id.slice(0,-4):"",o={};for(let[c,a]of Object.entries(s))a?.unique_id.startsWith(r)&&(o[a.unique_id.slice(r.length)]=c);this._resolvedFor===t&&(this._keys=o)}_state(t){let e=this._keys?.[t];return e?this.hass.states[e]:void 0}_call(t,e,s,i={}){this.hass.callService(t,e,{entity_id:this._keys[s],...i})}_moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:this._keys[t]},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return h;let t=this.hass.devices[this._config.device_id];if(!t)return d`<ha-card><div class="content">Feeder not found</div></ha-card>`;let e=j.indexOf(this._config.preset??"normal");return d`<ha-card>
      <div class="header">
        <span class="title">${t.name_by_user??t.name}</span>
        ${this._keys?this._status():h}
      </div>
      ${this._keys?d`<div class="content">
            ${this._supplies()} ${this._feed()}
            ${e>=1?d`${this._schedule()} ${this._today(e>=2?1/0:Ut)}`:h}
            ${e>=2?this._settings():h}
          </div>`:h}
    </ha-card>`}_status(){let t=this._state("battery_charging")?.state==="on";return d`<div class="chips">
      ${Ht.filter(e=>this._state(e)).map(e=>{let s=this._state(e);return d`<button class="chip" title=${s.attributes.friendly_name} @click=${()=>this._moreInfo(e)}>
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${this.hass.formatEntityState(s)}
          ${e==="battery_level"&&t?d`<ha-icon icon="mdi:flash"></ha-icon>`:h}
        </button>`})}
    </div>`}_row(t,e,s){let i=this._state(t);return i?d`<div class="row">
      <button class="name" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${i}></ha-state-icon>
        ${e}
      </button>
      ${s}
    </div>`:h}_supplies(){let t=this._state("set_food_remaining"),e=this._state("desiccant_expiry");return d`
      ${t?this._row("set_food_remaining","Food",d`<input
                type="range"
                min="0"
                max="100"
                .value=${t.state}
                @change=${s=>this._call("number","set_value","set_food_remaining",{value:s.target.value})}
              />
              <span class="value">${this.hass.formatEntityState(t)}</span>`):h}
      ${e?this._row("desiccant_expiry","Desiccant",d`<span class="value">${this.hass.formatEntityState(e)}</span>
              <button class="action" @click=${()=>this._call("button","press","reset_desiccant")}>
                Reset
              </button>`):h}
    `}_feed(){let t=this._state("manual_feed_portions");return t?this._row("manual_feed_portions","Portions",d`${this._numberInput("manual_feed_portions",t)}
        <button class="action primary" @click=${()=>this._call("button","press","feed")}>Feed</button>`):h}_schedule(){let t=Object.keys(this._keys).map(e=>/^schedule_(\d+)_time$/.exec(e)?.[1]).filter(e=>e!==void 0).sort((e,s)=>Number(e)-Number(s));return t.length?d`<h3>Schedule</h3>
      ${t.map(e=>{let s=this._state(`schedule_${e}_time`),i=this._state(`schedule_${e}_enabled`),r=this._state(`schedule_${e}_portions`),o=i?.attributes.days;return d`<div class="row meal ${i?.state==="on"?"":"off"}">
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
          ${r?this._numberInput(`schedule_${e}_portions`,r):h}
        </div>`})}`:h}_today(t){let e=Object.keys(gt).filter(i=>this._state(i)),s=this._state("today_events")?.attributes.events??[];return d`<h3>Today</h3>
      <div class="stats">
        ${e.map(i=>d`<button class="stat" @click=${()=>this._moreInfo(i)}>
            <span class="stat-value">${this.hass.formatEntityState(this._state(i))}</span>
            <span class="stat-label">${gt[i]}</span>
          </button>`)}
      </div>
      ${s.slice(0,t).map(i=>d`<div class="event">
          <span class="time">${i.createTime?.split(" ").pop()}</span>${i.eventDesc}
        </div>`)}`}_settings(){let t=this._state("button_lockout"),e=this._state("meal_call_sound");return!t&&!e?h:d`<h3>Settings</h3>
      ${this._row("button_lockout","Button lockout",d`<ha-switch
          .checked=${t?.state==="on"}
          @change=${()=>this._call("switch","toggle","button_lockout")}
        ></ha-switch>`)}
      ${this._row("meal_call_sound","Meal call",d`<select
          @change=${s=>this._call("select","select_option","meal_call_sound",{option:s.target.value})}
        >
          ${(e?.attributes.options??[]).map(s=>d`<option .value=${s} ?selected=${s===e?.state}>${s}</option>`)}
        </select>`)}`}_numberInput(t,e){let{min:s,max:i,step:r}=e.attributes;return d`<input
      type="number"
      .value=${e.state}
      min=${s}
      max=${i}
      step=${r}
      @change=${o=>this._call("number","set_value",t,{value:o.target.value})}
    />`}static styles=M(ft)};customElements.define("hgsmart-feeder-card",Y);(window.customCards??=[]).push({type:"hgsmart-feeder-card",name:"HGSmart Pet Feeder",description:"Status, manual feeding and schedule for an HGSmart feeder",preview:!0});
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
