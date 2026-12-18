import { useState } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Gauge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { saveDisplaySettingsFn } from './api.functions';
import { displaySettingsQuery } from './queries';
import type { DistanceUnit } from '@/lib/ritora/types';

const options: { value: DistanceUnit; label: string; description: string }[] = [
  { value: 'km', label: 'Kilometres (km)', description: 'Distances and odometer readings in kilometres' },
  { value: 'mi', label: 'Miles (mi)', description: 'Distances and odometer readings in miles' },
];

export function DistanceSettings() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(displaySettingsQuery);
  const save = useServerFn(saveDisplaySettingsFn);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const mutation = useMutation({
    mutationFn: save,
    onMutate: () => {
      setError('');
      setNotice('');
    },
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      queryClient.setQueryData(displaySettingsQuery.queryKey, result.data);
      setNotice('Your distance unit has been saved.');
      await queryClient.invalidateQueries({ queryKey: ['ritora', 'display-settings'] });
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'The distance unit could not be saved.'),
  });

  return (
    <section className="panel" aria-labelledby="distance-settings-title">
      <div className="panel-header">
        <div className="panel-heading" id="distance-settings-title">
          <Gauge />
          Distance units
        </div>
      </div>
      <div className="trip-body">
        <p className="subtitle">
          Choose how distances and odometer readings appear across your workspace. Your existing records stay stored in kilometres.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {options.map((option) => (
            <Button
              key={option.value}
              variant={data.distance_unit === option.value ? 'default' : 'outline'}
              className="h-auto flex-1 flex-col items-start gap-1 px-4 py-3 whitespace-normal text-left"
              aria-pressed={data.distance_unit === option.value}
              disabled={mutation.isPending || data.distance_unit === option.value}
              onClick={() => mutation.mutate({ data: { distance_unit: option.value } })}
            >
              <strong>{option.label}</strong>
              <span className="text-xs font-normal opacity-80">{option.description}</span>
            </Button>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="text-xs text-primary" role="status">{notice}</p>}
      </div>
    </section>
  );
}
