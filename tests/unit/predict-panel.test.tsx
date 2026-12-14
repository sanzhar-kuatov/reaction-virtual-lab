import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { FeedbackProvider } from '@/components/ui';
import { experimentById } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import { makeAttempt } from '@/data/factories';
import type { Attempt } from '@/data/types';
import { PredictPanel } from '@/features/workflow/PredictPanel';

function Harness({ onLock }: { onLock: (a: Attempt) => void }) {
  const [a, setA] = useState(() => makeAttempt('s1', 'e02', 1));
  const def = experimentById('e02')!;
  return (
    <FeedbackProvider>
      <PredictPanel
        def={def}
        attempt={a}
        update={async (fn) => { setA((cur) => { const next = fn(cur); if (next.prediction.lockedAt) onLock(next); return next; }); }}
        onLocked={() => {}}
      />
    </FeedbackProvider>
  );
}

describe('Болжа панелі', () => {
  it('нұсқа, себеп және сенімділік толмайынша бекіту батырмасы өшік', async () => {
    const user = userEvent.setup();
    let lockedAttempt: Attempt | null = null;
    render(<Harness onLock={(a) => (lockedAttempt = a)} />);
    const lockBtn = screen.getByTestId('lock-prediction');
    expect(lockBtn).toBeDisabled();
    await user.click(screen.getByText('өзгермейді', { exact: true }));
    expect(lockBtn).toBeDisabled();
    await user.type(screen.getByTestId('reasoning'), 'өйткені газ колбадан шықпайды');
    expect(lockBtn).toBeDisabled();
    await user.click(screen.getByTestId('confidence-2'));
    expect(lockBtn).toBeEnabled();
    await user.click(lockBtn);
    await user.click(await screen.findByRole('button', { name: 'Бекіту және бастау' }));
    expect(lockedAttempt).not.toBeNull();
    expect(lockedAttempt!.stage).toBe('observe');
    expect(lockedAttempt!.prediction.confidence).toBe(2);
  });

  it('бекітуге дейін кілт пен түсіндірме мәтіні көрсетілмейді', () => {
    const { container } = render(<Harness onLock={() => {}} />);
    const text = container.textContent ?? '';
    expect(text).not.toContain(KEYS.e02.explanation.slice(0, 40));
    expect(text).not.toContain(KEYS.e02.law.slice(0, 30));
  });
});
