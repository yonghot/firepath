'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MAX_FREE_SCENARIOS, useScenarioStore } from '@/stores/scenario.store';
import { useCalculatorStore } from '@/stores/calculator.store';
import { scenarioSummary } from '@/lib/engine/scenario-compare';
import { toast } from 'sonner';

interface ScenarioManagerProps {
  onCompare: () => void;
  agreed: boolean;
}

export function ScenarioManager({ onCompare, agreed }: ScenarioManagerProps) {
  const { input } = useCalculatorStore();
  const { scenarios, addScenario, removeScenario, setCompare } = useScenarioStore();
  // From the hook, not canAddScenario(): that one already sees the saved scenarios while the server's HTML is being hydrated.
  const canAdd = scenarios.length < MAX_FREE_SCENARIOS;
  const [newName, setNewName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const nameId = useId();

  const handleAdd = () => {
    const name = newName.trim() || `Scenario ${scenarios.length + 1}`;
    if (addScenario(name, input)) {
      setNewName('');
      setIsAdding(false);
      toast.success(`"${name}" saved`);
    } else {
      toast.error('Maximum 2 scenarios (free tier)');
    }
  };

  const handleCompare = () => {
    setCompare([scenarios[0].id, scenarios[1].id]);
    onCompare();
  };

  return (
    <section aria-labelledby="scenarios-heading" data-visit-section="scenarios" data-visit-field="compare">
      <h2 id="scenarios-heading" className="text-2xl font-semibold">
        What if you spent $5,000 less?
      </h2>
      <p className="mt-3 max-w-read">
        {scenarios.length === 0
          ? 'Save the numbers entered now, change one of them, save again, then see both side by side.'
          : scenarios.length === 1
            ? 'Change a number, then save a second scenario to compare it with the first.'
            : 'Both scenarios are saved in this browser.'}
        {agreed ? null : ' The comparison opens after you agree to the terms.'}
      </p>

      {scenarios.length > 0 && (
        <ul className="mt-4 max-w-read">
          {scenarios.map((scenario) => (
            <li key={scenario.id} className="flex items-center justify-between gap-3 border-t py-2 last:border-b">
              <span className="min-w-0">
                <span className="block truncate font-medium">{scenario.name}</span>
                <span className="block text-sm text-muted-foreground tabular-nums">
                  {scenarioSummary(scenario, scenarios, agreed)}
                </span>
              </span>
              <Button variant="ghost" onClick={() => removeScenario(scenario.id)} aria-label={`Remove ${scenario.name}`}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {isAdding ? (
        <div className="mt-4 max-w-sm">
          <label htmlFor={nameId} className="mb-1 block text-sm font-medium">
            Scenario name
          </label>
          <div className="flex gap-2">
            <Input
              id={nameId}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={`Scenario ${scenarios.length + 1}`}
              className="h-12 border-field text-base md:text-base"
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              autoFocus
            />
            <Button variant="outline" className="h-12 shrink-0 border-field px-5 text-base" onClick={handleAdd}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          className="mt-4 h-12 border-field px-5 text-base"
          onClick={canAdd ? () => setIsAdding(true) : handleCompare}
        >
          {canAdd ? 'Save this scenario' : 'Compare the two scenarios'}
        </Button>
      )}
    </section>
  );
}
