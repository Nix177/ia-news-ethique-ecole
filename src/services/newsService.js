const N8N_WEBHOOK_URL = 'https://n8n.srv893937.hstgr.cloud/webhook/get-cached-news';
export function sourceLink(value){
  try{
    const url=new URL(value);
    return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&!/(^|\.)example\.(com|net|org)$/.test(url.hostname) ? url.href : '';
  }catch{return ''}
}
const examples=[
  {id:'school',category:'SOCIETY',
   topicTitle:{fr:'Un téléphone dans la cour ?',en:'Phones in the playground?',de:'Handys auf dem Pausenplatz?'},
   summary:{fr:'Une classe propose de ranger les téléphones à la récréation. Une élève utilise le sien pour traduire les règles des jeux.',en:'A class wants to put phones away at break. One pupil uses a phone to translate game rules.',de:'Eine Klasse möchte in der Pause die Handys weglegen. Eine Schülerin übersetzt damit die Spielregeln.'}},
  {id:'garden',category:'NATURE',
   topicTitle:{fr:'À qui appartient le jardin ?',en:'Whose garden is it?',de:'Wem gehört der Garten?'},
   summary:{fr:'Un quartier transforme un terrain de jeux en jardin partagé. Les enfants veulent garder une place pour jouer au ballon.',en:'A neighbourhood turns a playground into a shared garden. The children want space to play ball.',de:'Im Quartier wird aus einem Spielplatz ein Gemeinschaftsgarten. Die Kinder wünschen sich weiterhin Platz zum Ballspielen.'}},
  {id:'ai',category:'TECH',
   topicTitle:{fr:'Qui choisit les livres ?',en:'Who chooses the books?',de:'Wer wählt die Bücher aus?'},
   summary:{fr:'Un logiciel recommande les livres les plus empruntés. Les titres moins connus ne sont plus proposés.',en:'A program recommends the most borrowed books. Lesser-known titles disappear from the list.',de:'Ein Programm empfiehlt die meistgelesenen Bücher. Weniger bekannte Titel verschwinden von der Liste.'}}
].map(x=>({...x,sources:[],countries:['GLOBAL'],example:true}));
export const newsService={
  async getLatestNews(country='GLOBAL'){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(N8N_WEBHOOK_URL+'?country='+encodeURIComponent(country),{signal:controller.signal});
      if(!response.ok)throw Error();
      let data=await response.json();
      if(Array.isArray(data)&&data[0]?.message?.content)data=data[0].message.content;
      if(typeof data==='string')data=JSON.parse(data.replace(/```json|```/gi,'').trim());
      if(!Array.isArray(data))data=data.clusters||Object.values(data).find(Array.isArray);
      const clean=data.map(x=>x?.fields||x).filter(x=>x?.topicTitle).map((row,i)=>{
        let countries=row.countries;
        if(typeof countries==='string'){try{countries=JSON.parse(countries)}catch{countries=[countries]}}
        countries=Array.isArray(countries)?countries.map(x=>['CH','SUISSE'].includes(x)?'SWITZERLAND':x):[];
        const sources=(Array.isArray(row.sources)?row.sources:[]).filter(src=>sourceLink(src?.url));
        return {...row,id:row.id||'article-'+i,sources,link:sourceLink(row.link)||sourceLink(row.url)||sources[0]?.url,
          countries,category:(Array.isArray(row.category)?row.category[0]:row.category)||'SOCIETY',example:false};
      });
      if(!clean.length)throw Error();
      return clean.filter(x=>country==='GLOBAL'||!x.countries.length||x.countries.includes(country)||x.countries.includes('GLOBAL'));
    }catch{return examples}
    finally{clearTimeout(timer)}
  }
};
