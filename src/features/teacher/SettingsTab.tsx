import { useState } from 'react';
import { hashPin, useApp } from '@/app/AppContext';
import { Button, Card, TextInput, useToast } from '@/components/ui';
import { store } from '@/data/store';

export function SettingsTab() {
  const { settings } = useApp();
  const toast = useToast();
  const [pin, setPin] = useState('');
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="text-lg font-bold">Оқушыға ғылыми түсіндірмені көрсету</h2>
        <p className="mt-1 text-sm text-ink-soft">Қосулы болса, оқушы «Негізде» кезеңін аяқтағаннан кейін ғана ғылыми түсіндірмені (нәтиже, заңдылық, модельдің шегі) көреді. «Бағытталған қате түсінік» және кілт оқушыға ешқашан көрсетілмейді.</p>
        <label className="mt-3 inline-flex items-center gap-2 font-semibold text-navy">
          <input type="checkbox" className="h-5 w-5 accent-[#0E9F8E]" checked={settings.showExplanation} onChange={(e) => store.saveSettings({ showExplanation: e.target.checked })} />
          Аяқтағаннан кейін түсіндірмені көрсету
        </label>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">Мұғалім режимінің PIN-коды</h2>
        <p className="mt-1 text-sm text-ink-soft">PIN-код кілт пен бағаларды оқушылардан жасыруға көмектеседі. Бұл — қорғаныс жүйесі емес: браузерге қол жеткізе алатын адам деректерді көре алады.</p>
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (!/^\d{4,8}$/.test(pin)) return toast('PIN-код 4–8 цифрдан тұруы керек', 'error'); await store.saveSettings({ teacherPinHash: hashPin(pin) }); setPin(''); toast('PIN-код орнатылды'); }}>
          <div className="w-48"><TextInput label={settings.teacherPinHash ? 'Жаңа PIN-код' : 'PIN-код'} type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="new-password" /></div>
          <Button type="submit">Сақтау</Button>
          {settings.teacherPinHash && <Button variant="secondary" onClick={async () => { await store.saveSettings({ teacherPinHash: null }); toast('PIN-код алынып тасталды'); }}>PIN-кодты алып тастау</Button>}
        </form>
      </Card>
    </div>
  );
}
