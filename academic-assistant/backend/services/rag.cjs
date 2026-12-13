// In-memory RAG: embeddings via cosine similarity on TF-IDF vectors
const store = [];

function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g,"").split(/\s+/).filter(Boolean);
}

function tfidf(tokens, allDocs) {
  const tf = {};
  tokens.forEach(t => tf[t] = (tf[t]||0) + 1);
  Object.keys(tf).forEach(t => tf[t] /= tokens.length);
  const idf = {};
  Object.keys(tf).forEach(t => {
    const df = allDocs.filter(d => d.tokens.includes(t)).length;
    idf[t] = Math.log((allDocs.length + 1) / (df + 1));
  });
  const vec = {};
  Object.keys(tf).forEach(t => vec[t] = tf[t] * idf[t]);
  return vec;
}

function cosine(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot=0, na=0, nb=0;
  keys.forEach(k => {
    dot += (a[k]||0)*(b[k]||0);
    na  += (a[k]||0)**2;
    nb  += (b[k]||0)**2;
  });
  return na && nb ? dot / (Math.sqrt(na)*Math.sqrt(nb)) : 0;
}

function index(text, metadata) {
  const tokens = tokenize(text);
  store.push({ text, tokens, metadata });
}

function retrieve(query, group, k=3) {
  const qTokens = tokenize(query);
  const allowed = store.filter(d =>
    !d.metadata.group || d.metadata.group === "all" || d.metadata.group === group
  );
  if (!allowed.length) return [];
  const qVec = tfidf(qTokens, allowed);
  return allowed
    .map(d => ({ ...d, score: cosine(qVec, tfidf(d.tokens, allowed)) }))
    .sort((a,b) => b.score - a.score)
    .slice(0, k);
}

module.exports = { index, retrieve };
