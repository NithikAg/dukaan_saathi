/* Login and sync. Sits on top of the app; the app's own code is unchanged. */
(function(){
var ls=localStorage,get=function(k){return ls.getItem('dsc_'+k)},put=function(k,v){v===null?ls.removeItem('dsc_'+k):ls.setItem('dsc_'+k,v)};
var applying=false,busy=false,timer=0,edits=0;
var K='acc ph pw in up out now ok wait input wrong exists slow net take leave unsent consent forgot code keep setpw'.split(' '),TXT={
"en": "Account|Mobile number|Password (6+)|Log in|Create account|Log out|Sync now|Saved online|Waiting to sync|Enter a 10 digit number and 6+ password|Wrong details|Account exists. Log in.|Too many tries. Wait 15 minutes.|No connection|Replace this phone’s data with your account’s? A backup is saved first.|Log out and remove data from this phone?|Not synced yet. Connect to the internet.|Your shop data, including customer names, numbers and udhaar, is stored online by the app owner. Create an account only if you agree.|Forgot password?|Recovery code|Write down this recovery code. You need it if you forget your password.|Set new password",
"hi": "खाता|मोबाइल नंबर|पासवर्ड (6+)|लॉग इन|खाता बनाएँ|लॉग आउट|अभी सिंक करें|ऑनलाइन सेव है|सिंक बाकी है|10 अंकों का नंबर और 6+ पासवर्ड डालें|जानकारी गलत है|खाता पहले से है। लॉग इन करें।|बहुत कोशिशें। 15 मिनट रुकें।|इंटरनेट नहीं है|इस फ़ोन का डेटा खाते के डेटा से बदलें? पहले बैकअप सेव होगा।|लॉग आउट करके इस फ़ोन से डेटा हटाएँ?|अभी सिंक नहीं हुआ। इंटरनेट जोड़ें।|आपकी दुकान का डेटा, ग्राहकों के नाम, नंबर और उधार सहित, ऐप मालिक के पास ऑनलाइन रहेगा। सहमत हों तभी खाता बनाएँ।|पासवर्ड भूल गए?|रिकवरी कोड|यह रिकवरी कोड लिख लें। पासवर्ड भूलने पर चाहिए होगा।|नया पासवर्ड रखें",
"gu": "ખાતું|મોબાઇલ નંબર|પાસવર્ડ (6+)|લૉગ ઇન|ખાતું બનાવો|લૉગ આઉટ|હમણાં સિંક કરો|ઓનલાઇન સેવ છે|સિંક બાકી છે|10 અંકનો નંબર અને 6+ પાસવર્ડ નાખો|વિગત ખોટી છે|ખાતું પહેલેથી છે. લૉગ ઇન કરો.|ઘણા પ્રયાસ. 15 મિનિટ રાહ જુઓ.|ઇન્ટરનેટ નથી|આ ફોનનો ડેટા ખાતાના ડેટાથી બદલવો? પહેલાં બેકઅપ સેવ થશે.|લૉગ આઉટ કરીને આ ફોનમાંથી ડેટા કાઢવો?|હજી સિંક નથી થયું. ઇન્ટરનેટ જોડો.|તમારી દુકાનનો ડેટા, ગ્રાહકોનાં નામ, નંબર અને ઉધાર સાથે, ઍપ માલિક પાસે ઓનલાઇન રહેશે. સંમત હો તો જ ખાતું બનાવો.|પાસવર્ડ ભૂલી ગયા?|રિકવરી કોડ|આ રિકવરી કોડ લખી લો. પાસવર્ડ ભૂલો ત્યારે જોઈશે.|નવો પાસવર્ડ રાખો",
"mr": "खाते|मोबाइल नंबर|पासवर्ड (6+)|लॉग इन|खाते तयार करा|लॉग आउट|आता सिंक करा|ऑनलाइन सेव्ह आहे|सिंक बाकी आहे|10 अंकी नंबर आणि 6+ पासवर्ड टाका|माहिती चुकीची आहे|खाते आधीच आहे. लॉग इन करा.|खूप प्रयत्न. 15 मिनिटे थांबा.|इंटरनेट नाही|या फोनचा डेटा खात्याच्या डेटाने बदलायचा? आधी बॅकअप सेव्ह होईल.|लॉग आउट करून या फोनमधील डेटा काढायचा?|अजून सिंक झाले नाही. इंटरनेट जोडा.|तुमच्या दुकानाचा डेटा, ग्राहकांची नावे, नंबर आणि उधारीसह, ॲप मालकाकडे ऑनलाइन राहील. मान्य असेल तरच खाते तयार करा.|पासवर्ड विसरलात?|रिकव्हरी कोड|हा रिकव्हरी कोड लिहून ठेवा. पासवर्ड विसरल्यास लागेल.|नवीन पासवर्ड ठेवा",
"bn": "অ্যাকাউন্ট|মোবাইল নম্বর|পাসওয়ার্ড (6+)|লগ ইন|অ্যাকাউন্ট খুলুন|লগ আউট|এখনই সিঙ্ক করুন|অনলাইনে সেভ আছে|সিঙ্ক বাকি|10 সংখ্যার নম্বর ও 6+ পাসওয়ার্ড দিন|তথ্য ভুল|অ্যাকাউন্ট আছে। লগ ইন করুন।|অনেক চেষ্টা। 15 মিনিট অপেক্ষা করুন।|ইন্টারনেট নেই|এই ফোনের ডেটা অ্যাকাউন্টের ডেটা দিয়ে বদলাবেন? আগে ব্যাকআপ সেভ হবে।|লগ আউট করে এই ফোন থেকে ডেটা মুছবেন?|এখনও সিঙ্ক হয়নি। ইন্টারনেট চালু করুন।|আপনার দোকানের ডেটা, ক্রেতার নাম, নম্বর ও বাকি সহ, অ্যাপ মালিকের কাছে অনলাইনে থাকবে। রাজি থাকলে তবেই অ্যাকাউন্ট খুলুন।|পাসওয়ার্ড ভুলে গেছেন?|রিকভারি কোড|এই রিকভারি কোড লিখে রাখুন। পাসওয়ার্ড ভুললে লাগবে।|নতুন পাসওয়ার্ড দিন",
"ta": "கணக்கு|மொபைல் எண்|கடவுச்சொல் (6+)|உள்நுழை|கணக்கு தொடங்கு|வெளியேறு|இப்போது ஒத்திசை|ஆன்லைனில் சேமித்தாச்சு|ஒத்திசைவு நிலுவை|10 இலக்க எண், 6+ கடவுச்சொல் தரவும்|விவரம் தவறு|கணக்கு உள்ளது. உள்நுழையவும்.|பல முயற்சிகள். 15 நிமிடம் காத்திருக்கவும்.|இணையம் இல்லை|இந்த போன் தரவை கணக்குத் தரவால் மாற்றவா? முதலில் பேக்அப் சேமிக்கப்படும்.|வெளியேறி இந்த போனிலிருந்து தரவை நீக்கவா?|இன்னும் ஒத்திசையவில்லை. இணையத்தை இணைக்கவும்.|உங்கள் கடைத் தரவு, வாடிக்கையாளர் பெயர், எண், கடன் உட்பட, ஆப் உரிமையாளரிடம் ஆன்லைனில் இருக்கும். ஒப்புக்கொண்டால் மட்டும் கணக்கு தொடங்கவும்.|கடவுச்சொல் மறந்ததா?|மீட்புக் குறியீடு|இந்த மீட்புக் குறியீட்டை எழுதி வைக்கவும். கடவுச்சொல் மறந்தால் தேவை.|புதிய கடவுச்சொல் வை",
"te": "ఖాతా|మొబైల్ నంబర్|పాస్‌వర్డ్ (6+)|లాగిన్|ఖాతా తెరవండి|లాగ్ అవుట్|ఇప్పుడే సింక్ చేయి|ఆన్‌లైన్‌లో సేవ్ అయింది|సింక్ బాకీ|10 అంకెల నంబర్, 6+ పాస్‌వర్డ్ ఇవ్వండి|వివరాలు తప్పు|ఖాతా ఉంది. లాగిన్ అవ్వండి.|చాలా ప్రయత్నాలు. 15 నిమిషాలు ఆగండి.|ఇంటర్నెట్ లేదు|ఈ ఫోన్ డేటాను ఖాతా డేటాతో మార్చాలా? ముందు బ్యాకప్ సేవ్ అవుతుంది.|లాగ్ అవుట్ చేసి ఈ ఫోన్ డేటా తీసేయాలా?|ఇంకా సింక్ కాలేదు. ఇంటర్నెట్ కలపండి.|మీ షాపు డేటా, కస్టమర్ల పేర్లు, నంబర్లు, అప్పులతో సహా, యాప్ యజమాని వద్ద ఆన్‌లైన్‌లో ఉంటుంది. ఒప్పుకుంటేనే ఖాతా తెరవండి.|పాస్‌వర్డ్ మర్చిపోయారా?|రికవరీ కోడ్|ఈ రికవరీ కోడ్ రాసుకోండి. పాస్‌వర్డ్ మర్చిపోతే కావాలి.|కొత్త పాస్‌వర్డ్ పెట్టండి",
"kn": "ಖಾತೆ|ಮೊಬೈಲ್ ನಂಬರ್|ಪಾಸ್‌ವರ್ಡ್ (6+)|ಲಾಗಿನ್|ಖಾತೆ ತೆರೆಯಿರಿ|ಲಾಗ್ ಔಟ್|ಈಗ ಸಿಂಕ್ ಮಾಡಿ|ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿದಿದೆ|ಸಿಂಕ್ ಬಾಕಿ|10 ಅಂಕಿಯ ನಂಬರ್, 6+ ಪಾಸ್‌ವರ್ಡ್ ಹಾಕಿ|ವಿವರ ತಪ್ಪು|ಖಾತೆ ಇದೆ. ಲಾಗಿನ್ ಮಾಡಿ.|ಹೆಚ್ಚು ಪ್ರಯತ್ನ. 15 ನಿಮಿಷ ಕಾಯಿರಿ.|ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ|ಈ ಫೋನ್ ಡೇಟಾವನ್ನು ಖಾತೆಯ ಡೇಟಾದಿಂದ ಬದಲಿಸಬೇಕೇ? ಮೊದಲು ಬ್ಯಾಕಪ್ ಉಳಿಯುತ್ತದೆ.|ಲಾಗ್ ಔಟ್ ಮಾಡಿ ಈ ಫೋನ್‌ನ ಡೇಟಾ ತೆಗೆಯಬೇಕೇ?|ಇನ್ನೂ ಸಿಂಕ್ ಆಗಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಜೋಡಿಸಿ.|ನಿಮ್ಮ ಅಂಗಡಿ ಡೇಟಾ, ಗ್ರಾಹಕರ ಹೆಸರು, ನಂಬರ್, ಉದ್ರಿ ಸೇರಿ, ಆ್ಯಪ್ ಮಾಲೀಕರ ಬಳಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿರುತ್ತದೆ. ಒಪ್ಪಿದರೆ ಮಾತ್ರ ಖಾತೆ ತೆರೆಯಿರಿ.|ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?|ರಿಕವರಿ ಕೋಡ್|ಈ ರಿಕವರಿ ಕೋಡ್ ಬರೆದಿಡಿ. ಪಾಸ್‌ವರ್ಡ್ ಮರೆತರೆ ಬೇಕಾಗುತ್ತದೆ.|ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ಇಡಿ",
"ml": "അക്കൗണ്ട്|മൊബൈൽ നമ്പർ|പാസ്‌വേഡ് (6+)|ലോഗിൻ|അക്കൗണ്ട് തുടങ്ങുക|ലോഗ് ഔട്ട്|ഇപ്പോൾ സിങ്ക് ചെയ്യുക|ഓൺലൈനിൽ സേവ് ആയി|സിങ്ക് ബാക്കി|10 അക്ക നമ്പറും 6+ പാസ്‌വേഡും നൽകുക|വിവരം തെറ്റാണ്|അക്കൗണ്ട് ഉണ്ട്. ലോഗിൻ ചെയ്യുക.|ഏറെ ശ്രമങ്ങൾ. 15 മിനിറ്റ് കാക്കുക.|ഇന്റർനെറ്റ് ഇല്ല|ഈ ഫോണിലെ ഡാറ്റ അക്കൗണ്ടിലെ ഡാറ്റ കൊണ്ട് മാറ്റണോ? ആദ്യം ബാക്കപ്പ് സേവ് ചെയ്യും.|ലോഗ് ഔട്ട് ചെയ്ത് ഈ ഫോണിലെ ഡാറ്റ നീക്കണോ?|ഇനിയും സിങ്ക് ആയില്ല. ഇന്റർനെറ്റ് ഓൺ ചെയ്യുക.|കടയിലെ ഡാറ്റ, ഉപഭോക്താക്കളുടെ പേര്, നമ്പർ, കടം ഉൾപ്പെടെ, ആപ്പ് ഉടമയുടെ പക്കൽ ഓൺലൈനായി ഉണ്ടാകും. സമ്മതമെങ്കിൽ മാത്രം അക്കൗണ്ട് തുടങ്ങുക.|പാസ്‌വേഡ് മറന്നോ?|റിക്കവറി കോഡ്|ഈ റിക്കവറി കോഡ് എഴുതി വെക്കുക. പാസ്‌വേഡ് മറന്നാൽ വേണം.|പുതിയ പാസ്‌വേഡ് വെക്കുക",
"pa": "ਖਾਤਾ|ਮੋਬਾਈਲ ਨੰਬਰ|ਪਾਸਵਰਡ (6+)|ਲੌਗ ਇਨ|ਖਾਤਾ ਬਣਾਓ|ਲੌਗ ਆਊਟ|ਹੁਣੇ ਸਿੰਕ ਕਰੋ|ਔਨਲਾਈਨ ਸੇਵ ਹੈ|ਸਿੰਕ ਬਾਕੀ ਹੈ|10 ਅੰਕਾਂ ਦਾ ਨੰਬਰ ਤੇ 6+ ਪਾਸਵਰਡ ਭਰੋ|ਜਾਣਕਾਰੀ ਗਲਤ ਹੈ|ਖਾਤਾ ਪਹਿਲਾਂ ਹੀ ਹੈ। ਲੌਗ ਇਨ ਕਰੋ।|ਬਹੁਤ ਕੋਸ਼ਿਸ਼ਾਂ। 15 ਮਿੰਟ ਰੁਕੋ।|ਇੰਟਰਨੈੱਟ ਨਹੀਂ ਹੈ|ਇਸ ਫ਼ੋਨ ਦਾ ਡੇਟਾ ਖਾਤੇ ਦੇ ਡੇਟਾ ਨਾਲ ਬਦਲੀਏ? ਪਹਿਲਾਂ ਬੈਕਅੱਪ ਸੇਵ ਹੋਵੇਗਾ।|ਲੌਗ ਆਊਟ ਕਰਕੇ ਇਸ ਫ਼ੋਨ ਤੋਂ ਡੇਟਾ ਹਟਾਈਏ?|ਅਜੇ ਸਿੰਕ ਨਹੀਂ ਹੋਇਆ। ਇੰਟਰਨੈੱਟ ਜੋੜੋ।|ਤੁਹਾਡੀ ਦੁਕਾਨ ਦਾ ਡੇਟਾ, ਗਾਹਕਾਂ ਦੇ ਨਾਂ, ਨੰਬਰ ਤੇ ਉਧਾਰ ਸਮੇਤ, ਐਪ ਮਾਲਕ ਕੋਲ ਔਨਲਾਈਨ ਰਹੇਗਾ। ਸਹਿਮਤ ਹੋ ਤਾਂ ਹੀ ਖਾਤਾ ਬਣਾਓ।|ਪਾਸਵਰਡ ਭੁੱਲ ਗਏ?|ਰਿਕਵਰੀ ਕੋਡ|ਇਹ ਰਿਕਵਰੀ ਕੋਡ ਲਿਖ ਲਵੋ। ਪਾਸਵਰਡ ਭੁੱਲਣ ਤੇ ਚਾਹੀਦਾ ਹੋਵੇਗਾ।|ਨਵਾਂ ਪਾਸਵਰਡ ਰੱਖੋ"
};
function x(k){return (TXT[DB.settings.lang]||TXT.en).split('|')[K.indexOf(k)]||''}
async function api(method,path,body){
  var r=await fetch('/api/'+path,{method:method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+get('token')},body:body?JSON.stringify(body):undefined});
  var j=await r.json();
  if(!r.ok){if(r.status===401&&j.error==='auth'){put('token',null);paint()}throw {status:r.status,error:j.error}}
  return j;
}
function snapshot(){return JSON.parse(backupJson()).data}
function mark(k){if(applying||k==='cart'||!get('token'))return;edits++;put('dirty','1');paint();clearTimeout(timer);timer=setTimeout(sync,500)}
var set=store.set,del=store.del;
store.set=function(k,v){var same=ls.getItem('ds_'+k)===JSON.stringify(v);set.call(store,k,v);if(!same)mark(k)};
store.del=function(k){var had=ls.getItem('ds_'+k)!==null;del.call(store,k);if(had)mark(k)};
/* "Erase data" and "Forgot PIN" clear this phone only: sign out first so the online copy is safe */
function signOut(){clearTimeout(timer);['token','dirty','ver','phone','slot'].forEach(function(k){put(k,null)})}
var erase=wipe;
wipe=function(){signOut();erase();paint()};

/* Merge: compare both phones with the last copy they shared, so bills and stock from both are kept */
function idb(val){return new Promise(function(ok,no){var o=indexedDB.open('dsc',1);o.onupgradeneeded=function(){o.result.createObjectStore('s')};o.onerror=no;o.onsuccess=function(){var tx=o.result.transaction('s','readwrite'),st=tx.objectStore('s'),q=val===undefined?st.get('base'):st.put(val,'base');tx.oncomplete=function(){o.result.close();ok(q.result)};tx.onerror=no}})}
var J=JSON.stringify;
function obj(b,l,r,add){
  var o={};Object.keys(Object.assign({},r,l)).forEach(function(k){
    if(b&&add.indexOf(k)>=0)o[k]=r2((+r[k]||0)+(+l[k]||0)-(+b[k]||0));
    else o[k]=b&&J(l[k])===J(b[k])?r[k]:l[k]});
  return o;
}
function list(b,l,r){
  var map=function(a){return new Map((a||[]).map(function(i){return [i.id,i]}))},B=map(b),L=map(l),R=map(r),out=[];
  new Set([...R.keys(),...L.keys()]).forEach(function(id){
    var o=B.get(id),m=L.get(id),n=R.get(id);
    if(m&&n)out.push(obj(o,m,n,['q','sc']));
    else{var one=m||n;if(!o||J(one)!==J(o))out.push(one)}
  });
  return out;
}
function merge(b,l,r){
  b=b||{};var d={};
  ['products','customers','ledger','suppliers','purchases','bills'].forEach(function(k){d[k]=list(b[k],l[k],r[k])});
  d.settings=obj(b.settings,l.settings,r.settings,[]);
  d.daily={};Object.keys(Object.assign({},r.daily,l.daily)).forEach(function(k){
    var m=l.daily[k],n=r.daily[k],o=(b.daily||{})[k];
    d.daily[k]=!m?n:!n?m:J(m)===J(n)?m:obj(o||{},m,n,['s','p','n','g','c','u','k'])});
  /* two offline phones can give out the same bill number: renumber the one not yet online */
  var online=new Set(r.bills.map(function(i){return i.id})),used=new Set(r.bills.map(function(i){return i.no}));
  var next=Math.max(+l.settings.billNo||1,+r.settings.billNo||1);
  d.bills.sort(function(a,c){return a.t-c.t}).forEach(function(i){
    if(online.has(i.id)||!used.has(i.no))return;
    var old=i.no;i.no=(d.settings.prefix||'')+String(next++).padStart(4,'0');
    d.ledger.forEach(function(e){if(e.b===i.id&&e.n)e.n=e.n.replace(old,i.no)});
  });
  d.settings.billNo=next;
  var cx=function(a){return new Set((a||[]).filter(function(i){return i.cx}).map(function(i){return i.id}))},was=cx(b.bills),mine=cx(l.bills),theirs=cx(r.bills);
  d.bills.forEach(function(i){
    if(mine.has(i.id)&&theirs.has(i.id)&&!was.has(i.id))i.l.forEach(function(n){var p=d.products.find(function(q){return q.id===n.p});if(p)p.q=r2(p.q-n.q)});
  });
  d.products.forEach(function(p){if(p.q<0)p.q=0});
  return d;
}
function apply(data){
  applying=true;
  var d=JSON.parse(J(data));
  DB.settings=Object.assign({},DEFAULTS,d.settings);
  ['products','customers','ledger','suppliers','purchases','bills'].forEach(function(k){DB[k]=d[k]||[]});
  DB.daily=d.daily||{};
  recomputeBalances();IDX=null;DM=null;saveAll();render();
  applying=false;
}
function idle(){var a=document.activeElement;return $('#sheet').hidden&&!(a&&a.tagName==='INPUT'&&a.value)}
/* Each phone gets its own bill series (0001, B0001, C0001) so partners never repeat a number */
async function register(){
  if(get('slot'))return;
  if(!get('dev'))put('dev',uid());
  put('slot',(await api('POST','device',{dev:get('dev')})).n);
}
var plainNo=billNoText;
billNoText=function(n){
  var s=+get('slot');if(!s)return plainNo(n);
  var head=(DB.settings.prefix||'')+(s>1?String.fromCharCode(64+Math.min(s,26)):''),max=0;
  DB.bills.forEach(function(b){var rest=String(b.no).slice(head.length);if(String(b.no).indexOf(head)===0&&/^\d+$/.test(rest))max=Math.max(max,+rest)});
  return head+String(max?max+1:s>1?1:n).padStart(4,'0');
};
/* sync again as soon as a bill or form is closed */
var shut=closeSheet;
closeSheet=function(){shut();setTimeout(sync,100)};
async function take(r){apply(r.data);await idb({ver:r.version,data:r.data});put('ver',r.version);put('dirty',null)}
async function sync(){
  if(!get('token')||busy)return;
  busy=true;
  try{
    flush();
    await register();
    var base=await idb(),ver=+get('ver')||0,r=await api('GET','data'+(ver?'?v='+ver:''));
    if(r.version!==ver&&r.data){
      if(!idle())return;
      flush();
      if(!get('dirty')){await take(r);return}
      apply(merge(base&&base.data,snapshot(),r.data));
      await idb({ver:r.version,data:r.data});put('ver',r.version);
    }
    if(get('dirty')||(!r.data&&!r.same)){
      var n=edits,sent=snapshot(),w=await api('PUT','data',{data:sent,base:r.version});
      await idb({ver:w.version,data:sent});put('ver',w.version);if(n===edits)put('dirty',null);
    }
  }catch(e){console.warn(e);if(e.status===409)setTimeout(sync,800)}
  finally{busy=false;paint()}
}
function showCode(c){openSheet(x('code'),'<p>'+x('keep')+'</p><h2 style="text-align:center;user-select:all">'+c.match(/.{4}/g).join('-')+'</h2><button class="btn primary block" data-act="closeSheet">OK</button>')}
async function sign(kind){
  var msg=$('#ccMsg'),phone=$('#ccPh').value.trim(),pw=$('#ccPw').value;
  msg.textContent='…';
  try{
    var j=await api('POST',kind,{phone:phone,password:pw,code:kind==='reset'?$('#ccCode').value:undefined});
    put('token',j.token);put('slot',null);await register();
    var r=await api('GET','data');
    if(r.data){
      if(!DB.settings.sample){if(!confirm(x('take'))){await api('POST','logout');put('token',null);msg.textContent='';paint();return}await doBackup()}
      await take(r);
    }else{put('ver',r.version);put('dirty','1');await sync()}
    put('phone',phone);closeSheet();render();if(j.code)showCode(j.code);else toast(x('ok'));
  }catch(e){msg.textContent=x(e.error)||x('net')}
  paint();
}
function sheet(){
  var on=get('token');
  openSheet(x('acc'),on?
    '<p><b class="num">'+esc(get('phone')||'')+'</b></p><p class="sub">'+x(get('dirty')?'wait':'ok')+'</p><div class="grid2"><button class="btn primary" data-act="ccSync">'+x('now')+'</button><button class="btn bad" data-act="ccOut">'+x('out')+'</button></div>':
    '<div class="cc"><input id="ccPh" type="tel" inputmode="numeric" maxlength="10" autocomplete="username" placeholder="'+x('ph')+'" aria-label="'+x('ph')+'"><input id="ccPw" type="password" autocomplete="current-password" placeholder="'+x('pw')+'" aria-label="'+x('pw')+'"><p id="ccMsg" role="alert"></p><div class="grid2"><button class="btn primary" data-act="ccIn">'+x('in')+'</button><button class="btn" data-act="ccUp">'+x('up')+'</button></div><p class="sub">'+x('consent')+'</p><button class="btn ghost small" data-act="ccForgot">'+x('forgot')+'</button></div>');
}
ACT.ccOpen=sheet;
ACT.ccIn=function(){sign('login')};
ACT.ccForgot=function(){openSheet(x('forgot'),'<div class="cc"><input id="ccPh" type="tel" maxlength="10" placeholder="'+x('ph')+'"><input id="ccCode" autocomplete="off" placeholder="'+x('code')+'"><input id="ccPw" type="password" autocomplete="new-password" placeholder="'+x('pw')+'"><p id="ccMsg" role="alert"></p><button class="btn primary block" data-act="ccReset">'+x('setpw')+'</button></div>')};
ACT.ccReset=function(){sign('reset')};
ACT.ccUp=function(){sign('signup')};
ACT.ccSync=async function(){await sync();closeSheet();toast(x(get('dirty')?'wait':'ok'))};
ACT.ccOut=async function(){
  await sync();
  if(get('dirty'))return toast(x('unsent'));
  if(!confirm(x('leave')))return;
  try{await api('POST','logout')}catch(e){}
  signOut();store.clear();location.reload();
};

var USER='<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/></svg>';
function paint(){
  var top=$('#top'),b=$('#ccBtn');
  if(!b){b=document.createElement('button');b.id='ccBtn';b.className='iconbtn';b.dataset.act='ccOpen';b.innerHTML=USER+'<i></i>';top.appendChild(b)}
  b.setAttribute('aria-label',x('acc'));
  b.dataset.state=get('token')?(get('dirty')?'wait':'ok'):'';
}
var css=document.createElement('style');
css.textContent='#ccBtn{position:relative}#ccBtn i{position:absolute;top:5px;right:5px;width:9px;height:9px;border-radius:50%}#ccBtn[data-state=ok] i{background:#22a45d}#ccBtn[data-state=wait] i{background:#f2a900}'+
 '.cc input{width:100%;box-sizing:border-box;min-height:48px;margin-bottom:10px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface2);color:var(--ink);font:inherit}#ccMsg{color:var(--bad);min-height:1.4em}'+
 '@media (prefers-reduced-motion:no-preference){button,.btn{transition:transform .12s}button:active,.btn:active{transform:scale(.95)}#sheet .panel{animation:ccUp .22s ease-out}#toast:not([hidden]){animation:ccUp .2s ease-out}@keyframes ccUp{from{opacity:0;translate:0 24px}}}';
document.head.appendChild(css);
new MutationObserver(function(){if(!$('#ccBtn'))paint()}).observe($('#top'),{childList:true});
document.addEventListener('click',function(e){if(e.target.closest('button')&&navigator.vibrate&&navigator.userActivation&&navigator.userActivation.isActive)navigator.vibrate(8)});
window.addEventListener('online',sync);
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')sync()});
setInterval(function(){if(document.visibilityState==='visible')sync()},5000);
paint();sync();
})();
