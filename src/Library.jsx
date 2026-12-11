import { BottomNav, Icon, Pills } from './ui.jsx';

export default function Library({ index, finished, filters, setFilters, savedCount }) {
  const { topic, level } = filters;
  const stories = index.stories.filter((s) => (topic === 'All' || s.topic === topic) && (level === 'All' || s.level === level));
  const doneCount = index.stories.filter((s) => finished[s.id]).length;

  return (
    <div className="screen">
      <div className="scroll">
        <header className="lib-header">
          <div className="ar greet" lang="ar" dir="rtl">أهلاً!</div>
          <h1>What will you read today?</h1>
          <div className="muted small">
            {index.stories.length} pieces · {doneCount} finished
          </div>
        </header>

        <div className="filters">
          <Pills label="Topic" value={topic} onChange={(t) => setFilters({ ...filters, topic: t })} options={['All', ...index.topics].map((t) => [t, t])} />
          <Pills label="Level" value={level} onChange={(l) => setFilters({ ...filters, level: l })} options={['All', ...index.levels].map((l) => [l, l === 'All' ? 'All levels' : l])} />
        </div>

        <main className="list">
          {stories.length === 0 && <p className="muted">Nothing here yet for that combination.</p>}
          {stories.map((s) => (
            <a key={s.id} href={`#/s/${s.id}`} className="card story-card">
              <div className="row between">
                <span className="eyebrow">
                  {s.kind} · {s.topic}
                </span>
                <span className="muted small">
                  {finished[s.id] ? (
                    <span className="done">
                      <Icon.check /> Read
                    </span>
                  ) : (
                    `${s.minutes} min`
                  )}
                </span>
              </div>
              <div className="ar story-title" lang="ar" dir="rtl">
                {s.titleAr}
              </div>
              <div className="row between">
                <span className="en-title">{s.titleEn}</span>
                <span className={'level ' + s.level.toLowerCase()}>{s.level}</span>
              </div>
            </a>
          ))}
        </main>
      </div>
      <BottomNav active="library" savedCount={savedCount} />
    </div>
  );
}
