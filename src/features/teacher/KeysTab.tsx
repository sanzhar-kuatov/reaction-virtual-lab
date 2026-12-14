import { EXPERIMENTS } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import { Card, LevelChip } from '@/components/ui';

export function KeysTab() {
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">Мұғалімге арналған кілт. Кілт оқушыларға таратылмайды.</p>
      {EXPERIMENTS.map((e) => {
        const k = KEYS[e.id];
        return (
          <Card key={e.id} className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold">Сценарий №{e.number}. {e.title}</h3>
              <LevelChip level={e.level} />
            </div>
            <p className="mt-2 text-sm">
              <strong className="text-teal-700">Дұрыс жауап: </strong>
              {e.parts.map((p) => `${p.label ? p.label + ' — ' : ''}${p.options.find((o) => o.id === k.correct[p.id])?.label}`).join('; ')}
            </p>
            <dl className="mt-2 grid gap-2 text-sm">
              <div><dt className="font-semibold text-navy">Нәтиже және түсіндірме</dt><dd>{k.explanation}</dd></div>
              <div><dt className="font-semibold text-red-800">Бағытталған қате түсінік</dt><dd>{k.misconception}</dd></div>
              <div><dt className="font-semibold text-navy">Модельдің шегі</dt><dd>{k.modelLimit}</dd></div>
            </dl>
          </Card>
        );
      })}
    </div>
  );
}
