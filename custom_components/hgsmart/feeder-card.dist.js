var L=globalThis,I=L.ShadowRoot&&(L.ShadyCSS===void 0||L.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,it=Symbol(),st=new WeakMap,D=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==it)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(I&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=st.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&st.set(e,t))}return t}toString(){return this.cssText}},P=n=>new D(typeof n=="string"?n:n+"",void 0,it);var nt=(n,t)=>{if(I)n.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=L.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,n.appendChild(s)}},z=I?n=>n:n=>n instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return P(e)})(n):n;var{is:Ut,defineProperty:Rt,getOwnPropertyDescriptor:Ht,getOwnPropertyNames:Ft,getOwnPropertySymbols:zt,getPrototypeOf:jt}=Object,U=globalThis,ot=U.trustedTypes,Bt=ot?ot.emptyScript:"",Wt=U.reactiveElementPolyfillSupport,E=(n,t)=>n,j={toAttribute(n,t){switch(t){case Boolean:n=n?Bt:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,t){let e=n;switch(t){case Boolean:e=n!==null;break;case Number:e=n===null?null:Number(n);break;case Object:case Array:try{e=JSON.parse(n)}catch{e=null}}return e}},at=(n,t)=>!Ut(n,t),rt={attribute:!0,type:String,converter:j,reflect:!1,useDefault:!1,hasChanged:at};Symbol.metadata??=Symbol("metadata"),U.litPropertyMetadata??=new WeakMap;var _=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=rt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Rt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:o}=Ht(this.prototype,t)??{get(){return this[e]},set(r){this[e]=r}};return{get:i,set(r){let d=i?.call(this);o?.call(this,r),this.requestUpdate(t,d,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??rt}static _$Ei(){if(this.hasOwnProperty(E("elementProperties")))return;let t=jt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(E("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(E("properties"))){let e=this.properties,s=[...Ft(e),...zt(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(z(i))}else t!==void 0&&e.push(z(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return nt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let o=(s.converter?.toAttribute!==void 0?s.converter:j).toAttribute(e,s.type);this._$Em=t,o==null?this.removeAttribute(i):this.setAttribute(i,o),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let o=s.getPropertyOptions(i),r=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:j;this._$Em=i;let d=r.fromAttribute(e,o.type);this[i]=d??this._$Ej?.get(i)??d,this._$Em=null}}requestUpdate(t,e,s,i=!1,o){if(t!==void 0){let r=this.constructor;if(i===!1&&(o=this[t]),s??=r.getPropertyOptions(t),!((s.hasChanged??at)(o,e)||s.useDefault&&s.reflect&&o===this._$Ej?.get(t)&&!this.hasAttribute(r._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:o},r){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,r??e??this[t]),o!==!0||r!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,o]of this._$Ep)this[i]=o;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,o]of s){let{wrapped:r}=o,d=this[i];r!==!0||this._$AL.has(i)||d===void 0||this.C(i,void 0,o,d)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};_.elementStyles=[],_.shadowRootOptions={mode:"open"},_[E("elementProperties")]=new Map,_[E("finalized")]=new Map,Wt?.({ReactiveElement:_}),(U.reactiveElementVersions??=[]).push("2.1.2");var G=globalThis,lt=n=>n,R=G.trustedTypes,ct=R?R.createPolicy("lit-html",{createHTML:n=>n}):void 0,_t="$lit$",f=`lit$${Math.random().toFixed(9).slice(2)}$`,gt="?"+f,Vt=`<${gt}>`,y=document,C=()=>y.createComment(""),k=n=>n===null||typeof n!="object"&&typeof n!="function",J=Array.isArray,qt=n=>J(n)||typeof n?.[Symbol.iterator]=="function",B=`[ 	
\f\r]`,w=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,dt=/-->/g,ht=/>/g,$=RegExp(`>|${B}(?:([^\\s"'>=/]+)(${B}*=${B}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),pt=/'/g,ut=/"/g,ft=/^(?:script|style|textarea|title)$/i,X=n=>(t,...e)=>({_$litType$:n,strings:t,values:e}),c=X(1),ne=X(2),oe=X(3),x=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),mt=new WeakMap,b=y.createTreeWalker(y,129);function vt(n,t){if(!J(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return ct!==void 0?ct.createHTML(t):t}var Kt=(n,t)=>{let e=n.length-1,s=[],i,o=t===2?"<svg>":t===3?"<math>":"",r=w;for(let d=0;d<e;d++){let a=n[d],u,h,p=-1,m=0;for(;m<a.length&&(r.lastIndex=m,h=r.exec(a),h!==null);)m=r.lastIndex,r===w?h[1]==="!--"?r=dt:h[1]!==void 0?r=ht:h[2]!==void 0?(ft.test(h[2])&&(i=RegExp("</"+h[2],"g")),r=$):h[3]!==void 0&&(r=$):r===$?h[0]===">"?(r=i??w,p=-1):h[1]===void 0?p=-2:(p=r.lastIndex-h[2].length,u=h[1],r=h[3]===void 0?$:h[3]==='"'?ut:pt):r===ut||r===pt?r=$:r===dt||r===ht?r=w:(r=$,i=void 0);let g=r===$&&n[d+1].startsWith("/>")?" ":"";o+=r===w?a+Vt:p>=0?(s.push(u),a.slice(0,p)+_t+a.slice(p)+f+g):a+f+(p===-2?d:g)}return[vt(n,o+(n[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},T=class n{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let o=0,r=0,d=t.length-1,a=this.parts,[u,h]=Kt(t,e);if(this.el=n.createElement(u,s),b.currentNode=this.el.content,e===2||e===3){let p=this.el.content.firstChild;p.replaceWith(...p.childNodes)}for(;(i=b.nextNode())!==null&&a.length<d;){if(i.nodeType===1){if(i.hasAttributes())for(let p of i.getAttributeNames())if(p.endsWith(_t)){let m=h[r++],g=i.getAttribute(p).split(f),M=/([.?@])?(.*)/.exec(m);a.push({type:1,index:o,name:M[2],strings:g,ctor:M[1]==="."?V:M[1]==="?"?q:M[1]==="@"?K:A}),i.removeAttribute(p)}else p.startsWith(f)&&(a.push({type:6,index:o}),i.removeAttribute(p));if(ft.test(i.tagName)){let p=i.textContent.split(f),m=p.length-1;if(m>0){i.textContent=R?R.emptyScript:"";for(let g=0;g<m;g++)i.append(p[g],C()),b.nextNode(),a.push({type:2,index:++o});i.append(p[m],C())}}}else if(i.nodeType===8)if(i.data===gt)a.push({type:2,index:o});else{let p=-1;for(;(p=i.data.indexOf(f,p+1))!==-1;)a.push({type:7,index:o}),p+=f.length-1}o++}}static createElement(t,e){let s=y.createElement("template");return s.innerHTML=t,s}};function S(n,t,e=n,s){if(t===x)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,o=k(t)?void 0:t._$litDirective$;return i?.constructor!==o&&(i?._$AO?.(!1),o===void 0?i=void 0:(i=new o(n),i._$AT(n,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=S(n,i._$AS(n,t.values),i,s)),t}var W=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??y).importNode(e,!0);b.currentNode=i;let o=b.nextNode(),r=0,d=0,a=s[0];for(;a!==void 0;){if(r===a.index){let u;a.type===2?u=new O(o,o.nextSibling,this,t):a.type===1?u=new a.ctor(o,a.name,a.strings,this,t):a.type===6&&(u=new Y(o,this,t)),this._$AV.push(u),a=s[++d]}r!==a?.index&&(o=b.nextNode(),r++)}return b.currentNode=y,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},O=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=S(this,t,e),k(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==x&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):qt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&k(this._$AH)?this._$AA.nextSibling.data=t:this.T(y.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=T.createElement(vt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let o=new W(i,this),r=o.u(this.options);o.p(e),this.T(r),this._$AH=o}}_$AC(t){let e=mt.get(t.strings);return e===void 0&&mt.set(t.strings,e=new T(t)),e}k(t){J(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let o of t)i===e.length?e.push(s=new n(this.O(C()),this.O(C()),this,this.options)):s=e[i],s._$AI(o),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=lt(t).nextSibling;lt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},A=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,o){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=o,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let o=this.strings,r=!1;if(o===void 0)t=S(this,t,e,0),r=!k(t)||t!==this._$AH&&t!==x,r&&(this._$AH=t);else{let d=t,a,u;for(t=o[0],a=0;a<o.length-1;a++)u=S(this,d[s+a],e,a),u===x&&(u=this._$AH[a]),r||=!k(u)||u!==this._$AH[a],u===l?t=l:t!==l&&(t+=(u??"")+o[a+1]),this._$AH[a]=u}r&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},V=class extends A{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},q=class extends A{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},K=class extends A{constructor(t,e,s,i,o){super(t,e,s,i,o),this.type=5}_$AI(t,e=this){if((t=S(this,t,e,0)??l)===x)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,o=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),o&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},Y=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){S(this,t)}};var Yt=G.litHtmlPolyfillSupport;Yt?.(T,O),(G.litHtmlVersions??=[]).push("3.3.3");var $t=(n,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let o=e?.renderBefore??null;s._$litPart$=i=new O(t.insertBefore(C(),o),o,void 0,e??{})}return i._$AI(n),i};var Z=globalThis,v=class extends _{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=$t(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return x}};v._$litElement$=!0,v.finalized=!0,Z.litElementHydrateSupport?.({LitElement:v});var Gt=Z.litElementPolyfillSupport;Gt?.({LitElement:v});(Z.litElementVersions??=[]).push("4.2.2");var N=["feed","progress","supplies","lid","schedule","today","events","settings"],bt={feed:"Manual feed",progress:"Daily progress",supplies:"Food and desiccant",lid:"Lid (SF35)",schedule:"Schedule",today:"Today's stats",events:"Today's events",settings:"Settings"},H=["feed","progress","supplies","schedule"],F="mdi:paw",yt=30,xt=20,St=7,At=3e3,Et=5,wt=["online","lid","battery_level"],Ct=new Set(["online","lid"]),Q={today_portions:"Portions dispensed",today_food_dispensed:"Food dispensed",eating_count:"Meals",eating_duration:"Eating time",left_eating_count:"Left meals",left_eating_duration:"Left eating time",right_eating_count:"Right meals",right_eating_duration:"Right eating time",last_meal_duration:"Last meal",last_scheduled_feed:"Last scheduled feed",last_manual_feed:"Last manual feed"},kt={"1_1":{icon:"mdi:calendar-clock",kind:"feed"},"1_2":{icon:"mdi:hand-pointing-down",kind:"feed"},"1_9":{icon:"mdi:alpha-l-circle",kind:"eat"},"1_10":{icon:"mdi:alpha-r-circle",kind:"eat"}},Tt={icon:"mdi:silverware-fork-knife",kind:"eat"},Ot=[["meal_call","Meal call"],["meal_call_sound","Meal call sound"],["button_lockout","Button lockout"],["lid_mode","Lid mode"],["lid_close_speed","Lid close speed"],["lid_close_delay","Lid close delay"],["grams_per_portion","Grams per portion"]];var Nt=()=>({schema:[{name:"device_id",required:!0,selector:{device:{integration:"hgsmart"}}},{name:"title",selector:{text:{}}},{name:"icon",selector:{icon:{placeholder:F}}},{name:"sections",selector:{select:{multiple:!0,reorder:!0,options:N.map(n=>({value:n,label:bt[n]}))}}},{name:"confirm_feed",selector:{boolean:{}}},{type:"expandable",name:"bowls",title:"Bowl names (two-bowl feeders)",schema:[{name:"left",selector:{text:{}}},{name:"right",selector:{text:{}}}]}],computeLabel:n=>({device_id:"Feeder",title:"Title",icon:"Icon",sections:"Sections",confirm_feed:"Tap Feed twice to feed",left:"Left bowl",right:"Right bowl"})[n.name],computeHelper:n=>n.name==="sections"?"Shown in this order, drag to rearrange. Left empty, the card shows the default ones":void 0}),Mt=n=>({device_id:Object.values(n.entities).find(e=>e.platform==="hgsmart"&&e.device_id)?.device_id??"",sections:[...H]});var Lt=`:host {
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

/* Daily progress */
.progress {
  display: grid;
  gap: 10px;
}
.segments {
  display: grid;
  gap: 4px;
}
.segment {
  height: 10px;
  border-radius: 5px;
  background: var(--divider-color);
  overflow: hidden;
}
.segment span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--primary-color);
}
.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
  gap: 8px;
}
.kpi {
  display: grid;
  gap: 2px;
  padding: 4px;
  border-radius: 8px;
  text-align: center;
}
.kpi-value {
  font-size: 1.3em;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.kpi-value small {
  margin-left: 2px;
  font-size: 0.65em;
  font-weight: 400;
  color: var(--secondary-text-color);
}
.kpi-label {
  font-size: 0.75em;
  color: var(--secondary-text-color);
}
.note {
  margin: 0;
  font-size: 0.875em;
  color: var(--secondary-text-color);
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
`;var Xt=["mon","tue","wed","thu","fri","sat","sun"],Zt=n=>Xt[(n.getDay()+6)%7],Dt=(n,t)=>!n.days||n.days.includes(Zt(t)),It=(n,t)=>n.filter(e=>e.time.includes(":")&&e.portions&&Dt(e,t)).sort((e,s)=>e.time.localeCompare(s.time)),Pt=(n,t)=>{let e=t;return n.map(s=>{let i=Math.min(e,s.portions);return e-=i,i/s.portions*100})},tt=(n,t=new Date)=>{let e;for(let r of n){if(!r.time.includes(":"))continue;let[d,a]=r.time.split(":").map(Number);for(let u=0;u<8;u++){let h=new Date(t.getFullYear(),t.getMonth(),t.getDate()+u,d,a);if(!(h<=t||!Dt(r,h))){(!e||h<e)&&(e=h);break}}}if(!e)return;let s=e.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});if(e.toDateString()!==t.toDateString())return{time:s,when:e.toLocaleDateString([],{weekday:"short"})};let i=Math.ceil((e.getTime()-t.getTime())/6e4),o=Math.floor(i/60);return{time:s,when:`in ${o?`${o}h `:""}${i%60}m`}};var et=class extends v{static properties={hass:{attribute:!1},_config:{state:!0},_keys:{state:!0},_scheduleOpen:{state:!0},_confirming:{state:!0}};_resolvedFor;_confirmTimer;static getConfigForm=Nt;static getStubConfig=Mt;setConfig(t){if(!t.device_id)throw new Error("Select a feeder");let e=t.sections?.filter(s=>!N.includes(s));if(e?.length)throw new Error(`Unknown sections: ${e.join(", ")}. Use: ${N.join(", ")}`);this._config=t}willUpdate(){this.hass&&this._resolvedFor!==this._config.device_id&&(this._resolvedFor=this._config.device_id,this._keys=void 0,this._resolveKeys(this._config.device_id))}async _resolveKeys(t){let e=Object.values(this.hass.entities).filter(d=>d.device_id===t).map(d=>d.entity_id),s=await this.hass.callWS({type:"config/entity_registry/get_entries",entity_ids:e}),i=Object.values(s).find(d=>d?.unique_id.endsWith("_feed")),o=i?i.unique_id.slice(0,-4):"",r={};for(let[d,a]of Object.entries(s))a?.unique_id.startsWith(o)&&(r[a.unique_id.slice(o.length)]=d);this._resolvedFor===t&&(this._keys=r)}_state(t){let e=this._keys?.[t];return e?this.hass.states[e]:void 0}_call(t,e,s,i={}){this.hass.callService(t,e,{entity_id:this._keys[s],...i})}_moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:this._keys[t]},bubbles:!0,composed:!0}))}render(){if(!this.hass||!this._config)return l;let t=this.hass.devices[this._config.device_id];if(!t)return c`<ha-card><div class="content">Feeder not found</div></ha-card>`;let e={feed:()=>this._feed(),supplies:()=>this._supplies(),schedule:()=>this._schedule(),today:()=>this._today(),events:()=>this._events(),progress:()=>this._progress(),lid:()=>this._lid(),settings:()=>this._settings()};return c`<ha-card>
      <div class="header">
        <div class="avatar"><ha-icon icon=${this._config.icon||F}></ha-icon></div>
        <div class="heading">
          <div class="title">${this._config.title||(t.name_by_user??t.name)}</div>
          ${this._keys?this._status():l}
        </div>
      </div>
      ${this._keys?c`<div class="content">
            ${(this._config.sections?.length?this._config.sections:H).map(s=>e[s]())}
          </div>`:l}
    </ha-card>`}_status(){let t=this._state("battery_charging")?.state==="on";return c`<div class="status">
      ${wt.filter(e=>this._state(e)).map(e=>{let s=this._state(e),i=this.hass.formatEntityState(s),o=Ct.has(e);return c`<button
          class="chip ${o?"icon":""} ${e==="online"&&s.state!=="on"?"alert":""}"
          title="${s.attributes.friendly_name}: ${i}"
          aria-label="${s.attributes.friendly_name}: ${i}"
          @click=${()=>this._moreInfo(e)}
        >
          <ha-state-icon .hass=${this.hass} .stateObj=${s}></ha-state-icon>
          ${o?l:i}
          ${e==="battery_level"&&t?c`<ha-icon icon="mdi:flash"></ha-icon>`:l}
        </button>`})}
      ${this._state("low_food")?.state==="on"?c`<button class="chip alert" @click=${()=>this._moreInfo("low_food")}>
            <ha-icon icon="mdi:bowl-outline"></ha-icon>
            Low food
          </button>`:l}
    </div>`}_row(t,e,s){let i=this._state(t);return i?c`<div class="row">
      <button class="name" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${i}></ha-state-icon>
        ${e}
      </button>
      ${s}
    </div>`:l}_supplies(){let t=this._state("set_food_remaining"),e=this._state("desiccant_expiry");if(!t&&!e)return l;let s=Number(e?.state);return c`<div class="supplies">
      ${t?this._tile("set_food_remaining","Food",Number(t.state)<xt,c`<input
              type="range"
              class="level"
              min="0"
              max="100"
              aria-label="Food level"
              .value=${t.state}
              style="--level: ${Number(t.state)}%"
              @change=${i=>this._call("number","set_value","set_food_remaining",{value:i.target.value})}
            />`):l}
      ${e?this._tile("desiccant_expiry","Desiccant",s<=St,c`<div class="bar" style="--level: ${Math.min(100,s/yt*100)}%"></div>
              <button class="link" @click=${()=>this._call("button","press","reset_desiccant")}>Reset</button>`):l}
    </div>`}_tile(t,e,s,i){let o=this._state(t);return c`<div class="tile ${s?"low":""}">
      <button class="tile-head" @click=${()=>this._moreInfo(t)}>
        <ha-state-icon .hass=${this.hass} .stateObj=${o}></ha-state-icon>
        <span class="tile-label">${e}</span>
        <span class="tile-value">${this.hass.formatEntityState(o)}</span>
      </button>
      <div class="tile-body">${i}</div>
    </div>`}_feed(){let t=this._state("manual_feed_portions");if(!t)return l;let e=Number(t.state),{min:s=1,max:i=9}=t.attributes,o=r=>this._call("number","set_value","manual_feed_portions",{value:r});return c`<div class="feed">
      <div class="stepper" role="group" aria-label="Portions">
        <button aria-label="Fewer portions" ?disabled=${e<=s} @click=${()=>o(e-1)}>
          <ha-icon icon="mdi:minus"></ha-icon>
        </button>
        <button class="count" @click=${()=>this._moreInfo("manual_feed_portions")}>
          <span class="count-value">${t.state}</span>
          ${e===1?"portion":"portions"}
        </button>
        <button aria-label="More portions" ?disabled=${e>=i} @click=${()=>o(e+1)}>
          <ha-icon icon="mdi:plus"></ha-icon>
        </button>
      </div>
      <button class="feed-button ${this._confirming?"confirming":""}" @click=${this._pressFeed}>
        <ha-icon icon="mdi:food"></ha-icon>
        ${this._confirming?"Tap to confirm":"Feed"}
      </button>
    </div>`}_pressFeed(){if(clearTimeout(this._confirmTimer),this._config.confirm_feed&&!this._confirming){this._confirming=!0,this._confirmTimer=window.setTimeout(()=>this._confirming=!1,At);return}this._confirming=!1,this._call("button","press","feed")}_slots(){return Object.keys(this._keys).map(t=>/^schedule_(\d+)_time$/.exec(t)?.[1]).filter(t=>t!==void 0).sort((t,e)=>Number(t)-Number(e))}_activeMeals(){return this._slots().filter(t=>this._state(`schedule_${t}_enabled`)?.state==="on").map(t=>({time:this._state(`schedule_${t}_time`)?.state??"",portions:Number(this._state(`schedule_${t}_portions`)?.state)||0,days:this._state(`schedule_${t}_enabled`)?.attributes.days}))}_schedule(){let t=this._slots();if(!t.length)return l;let e=this._activeMeals(),s=tt(e),i=()=>this._scheduleOpen=!this._scheduleOpen;return c`<div class="row schedule">
        <button class="name" @click=${i}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon>
          <span>Schedule <span class="muted">· ${e.length} active</span></span>
        </button>
        ${s?c`<span class="pill">${s.time} · ${s.when}</span>`:l}
        <button class="action" aria-expanded=${String(!!this._scheduleOpen)} @click=${i}>
          ${this._scheduleOpen?"Done":"Edit"}
        </button>
      </div>
      ${this._scheduleOpen?this._meals(t):l}`}_meals(t){return c`<div class="meals">
      ${t.map(e=>{let s=this._state(`schedule_${e}_time`),i=this._state(`schedule_${e}_enabled`),o=this._state(`schedule_${e}_portions`),r=i?.attributes.days;return c`<div class="row meal ${i?.state==="on"?"":"off"}">
          <ha-switch
            .checked=${i?.state==="on"}
            @change=${()=>this._call("switch","toggle",`schedule_${e}_enabled`)}
          ></ha-switch>
          <input
            type="time"
            .value=${s?.state.includes(":")?s.state.slice(0,5):""}
            @change=${d=>this._call("time","set_value",`schedule_${e}_time`,{time:`${d.target.value}:00`})}
          />
          <span class="days">${r?.map(d=>d[0].toUpperCase()+d.slice(1)).join(" ")}</span>
          ${o?this._numberInput(`schedule_${e}_portions`,o):l}
        </div>`})}
    </div>`}_today(){let t=Object.keys(Q).filter(e=>this._state(e));return t.length?c`<h3>Today</h3>
      <div class="stats">
        ${t.map(e=>c`<button class="stat" @click=${()=>this._moreInfo(e)}>
            <ha-state-icon .hass=${this.hass} .stateObj=${this._state(e)}></ha-state-icon>
            <span class="stat-text">
              <span class="stat-value">${this.hass.formatEntityState(this._state(e))}</span>
              <span class="stat-label">${this._statLabel(e)}</span>
            </span>
          </button>`)}
      </div>`:l}_events(){let t=this._state("today_events")?.attributes.events??[];return c`<h3>Events</h3>
      ${t.length?c`<ol class="timeline">
            ${t.slice(0,Et).map(e=>{let{icon:s,kind:i}=kt[e.event??""]??Tt;return c`<li class="event">
                <span class="time">${e.createTime?.split(" ").pop()}</span>
                <span class="dot ${i}"><ha-icon icon=${s}></ha-icon></span>
                <span>${e.eventDesc}</span>
              </li>`})}
          </ol>`:c`<div class="empty">Nothing yet today</div>`}`}_statLabel(t){let e=this._config.bowls??{};return Q[t].replace(/^(Left|Right)/,s=>s==="Left"?e.left||s:e.right||s)}_progress(){let t=this._state("today_portions");if(!t)return c`<h3>Daily progress</h3>
        <p class="note">
          Enable the <b>Today's Dispensed Portions</b> sensor to follow today's food.
          <button class="link" @click=${this._openDevice}>Open device</button>
        </p>`;let e=this._activeMeals(),s=It(e,new Date),i=Number(t.state)||0,o=s.reduce((h,p)=>h+p.portions,0),r=Pt(s,i),d=this._state("today_food_dispensed"),a=Number(this._state("grams_per_portion")?.state),u=tt(e);return c`<h3>Daily progress</h3>
      <div class="progress">
        <div class="segments" style="grid-template-columns: ${s.map(h=>`${h.portions}fr`).join(" ")||"1fr"}">
          ${s.length?s.map((h,p)=>c`<div class="segment" title="${h.time.slice(0,5)} · ${h.portions} portions">
                  <span style="width: ${r[p]}%"></span>
                </div>`):c`<div class="segment"><span style="width: ${i?100:0}%"></span></div>`}
        </div>
        <div class="kpis">
          <button class="kpi" @click=${()=>this._moreInfo("today_portions")}>
            <span class="kpi-value">${i}${o?c`<small>/${o}</small>`:l}</span>
            <span class="kpi-label">Portions</span>
          </button>
          ${d&&a?c`<button class="kpi" @click=${()=>this._moreInfo("today_food_dispensed")}>
                <span class="kpi-value">
                  ${Math.round(Number(d.state))}${o?c`<small>/${Math.round(o*a)}</small>`:l}
                  <small>g</small>
                </span>
                <span class="kpi-label">Grams</span>
              </button>`:l}
          <button class="kpi" @click=${()=>this._scheduleOpen=!0}>
            <span class="kpi-value">${u?.time??"\u2013"}</span>
            <span class="kpi-label">${u?`Next meal ${u.when}`:"No meals planned"}</span>
          </button>
        </div>
      </div>`}_openDevice(){history.pushState(null,"",`/config/devices/device/${this._config.device_id}`),window.dispatchEvent(new CustomEvent("location-changed"))}_lid(){if(!this._keys.open_lid)return l;let t=this._state("lid");return this._row(t?"lid":"open_lid","Lid",c`${t?c`<span class="value">${this.hass.formatEntityState(t)}</span>`:l}
        <button class="action" @click=${()=>this._call("button","press","open_lid")}>Open</button>
        <button class="action" @click=${()=>this._call("button","press","close_lid")}>Close</button>`)}_settings(){let t=Ot.filter(([e])=>this._state(e));return t.length?c`<h3>Settings</h3>
      ${t.map(([e,s])=>this._row(e,s,this._control(e,this._state(e))))}`:l}_control(t,e){switch(e.entity_id.split(".")[0]){case"switch":return c`<ha-switch
          .checked=${e.state==="on"}
          @change=${()=>this._call("switch","toggle",t)}
        ></ha-switch>`;case"select":return c`<select
          @change=${s=>this._call("select","select_option",t,{option:s.target.value})}
        >
          ${(e.attributes.options??[]).map(s=>c`<option .value=${s} ?selected=${s===e.state}>${s}</option>`)}
        </select>`;case"number":return c`${this._numberInput(t,e)}
          ${e.attributes.unit_of_measurement?c`<span class="unit">${e.attributes.unit_of_measurement}</span>`:l}`;default:return c`<span class="value">${this.hass.formatEntityState(e)}</span>`}}_numberInput(t,e){let{min:s,max:i,step:o}=e.attributes;return c`<input
      type="number"
      .value=${e.state}
      min=${s}
      max=${i}
      step=${o}
      @change=${r=>this._call("number","set_value",t,{value:r.target.value})}
    />`}static styles=P(Lt)};customElements.define("hgsmart-feeder-card",et);(window.customCards??=[]).push({type:"hgsmart-feeder-card",name:"HGSmart Pet Feeder",description:"Status, manual feeding and schedule for an HGSmart feeder",preview:!0});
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
