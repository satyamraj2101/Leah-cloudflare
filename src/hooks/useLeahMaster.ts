import { useState, useEffect } from 'react';
import { MasterData, Country, IntakeFieldGroup, NdaTemplate } from '../types';

const EMPTY: MasterData = { countries: [], intakeFieldGroups: [], templates: [] };

export function useLeahMaster() {
  const [data, setData] = useState<MasterData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetch('/api/master/countries').then(r => r.json()),
      fetch('/api/master/intake-fields').then(r => r.json()),
      fetch('/api/master/templates').then(r => r.json()),
    ])
      .then(([countriesRaw, fieldsRaw, templatesRaw]) => {
        if (cancelled) return;
        const countries: Country[] = Array.isArray(countriesRaw?.data)
          ? countriesRaw.data
          : Array.isArray(countriesRaw) ? countriesRaw : [];

        const intakeFieldGroups: IntakeFieldGroup[] = Array.isArray(fieldsRaw?.data)
          ? fieldsRaw.data
          : Array.isArray(fieldsRaw) ? fieldsRaw : [];

        const templates: NdaTemplate[] = Array.isArray(templatesRaw?.data)
          ? templatesRaw.data
          : Array.isArray(templatesRaw) ? templatesRaw : [];

        setData({ countries, intakeFieldGroups, templates });
        setLoading(false);
      })
      .catch((e) => {
        if (!cancelled) { setError(e.message); setLoading(false); }
      });

    return () => { cancelled = true; };
  }, []);

  return { ...data, loading, error };
}
