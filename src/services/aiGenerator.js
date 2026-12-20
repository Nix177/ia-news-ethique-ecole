import {sourceLink} from './newsService.js';


export const aiGenerator = {
  async generateSession(newsCluster, ageRange, language = 'fr') {
    const N8N_WEBHOOK_URL = 'https://n8n.srv893937.hstgr.cloud/webhook/generate-lesson';

    const titleString = typeof newsCluster.topicTitle === 'object'
      ? (newsCluster.topicTitle[language] || newsCluster.topicTitle['fr'] || 'Sujet')
      : (newsCluster.topicTitle || 'Sujet');

    const summaryString = newsCluster.summary && typeof newsCluster.summary === 'object'
      ? (newsCluster.summary[language] || newsCluster.summary['fr'] || '')
      : (newsCluster.summary || '');

    const local=()=>this._getMockSession(newsCluster,ageRange,titleString,summaryString,language);
    if(newsCluster.example)return local();
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),30000);
    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST', signal:controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: titleString,
          category: newsCluster.category || "SOCIETY", // Ajout de la catégorie
          sources: newsCluster.sources || [],
          summary: summaryString, 
          customArticleText: newsCluster.content || "", 
          ageRange: ageRange,
          isCustom: newsCluster.isCustom || false,
          language: language
        })
      });

      if (response.ok) {
        const body=await response.json();
        const lesson=Array.isArray(body)?body[0]:body;
        if(!lesson?.mainQuestion||!Array.isArray(lesson.discussionGuide))return local();
        return {...lesson,sources:(Array.isArray(lesson.sources)?lesson.sources:[]).filter(x=>sourceLink(x?.url))};
      } else {
        throw new Error("Erreur réseau");
      }
    }catch{return local()}
    finally{clearTimeout(timer)}
  },
  _getMockSession(cluster, ageRange, titleString, summaryString, language) {
    const young=['4-5','6-7'].includes(ageRange);
    const texts={
      fr:["Discussion en classe","Imagine la scène et raconte ce que tu vois.","Distingue les faits, les opinions et les personnes concernées.","Qu’est-ce qui serait juste pour chacun ?","Qui est concerné par cette décision ?","Quelle règle proposerais-tu ?","Dans quel cas changerais-tu d’avis ?","Reformule un argument que tu as entendu."],
      en:["Class discussion","Imagine the scene and describe what you see.","Identify facts, opinions and the people involved.","What would be fair to everyone?","Who is affected?","What rule would you suggest?","What might change your mind?","Restate an argument you heard."],
      de:["Klassengespräch","Stell dir die Szene vor und beschreibe sie.","Unterscheide Fakten und Meinungen. Wer ist beteiligt?","Was wäre für alle fair?","Wen betrifft der Entscheid?","Welche Regel schlägst du vor?","Wann würdest du deine Meinung ändern?","Gib ein gehörtes Argument in eigenen Worten wieder."]
    };
    const t=texts[language]||texts.fr;
    return {local:true,example:!!cluster.example,title:cluster.isCustom?t[0]:titleString,introduction:t[0]+' · '+ageRange,
      theoreticalContext:t[young?1:2],newsSummary:summaryString||cluster.content||'',mainQuestion:t[3],
      discussionGuide:t.slice(4,young?6:7).map(question=>({question,purpose:t[young?1:2]})),conclusion:t[7]};
  }
};
