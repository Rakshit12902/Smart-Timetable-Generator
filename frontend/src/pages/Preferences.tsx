import Constraints from './Constraints';
import MyPreferences from './faculty/MyPreferences';

export default function Preferences() {
  const { role, contextId } = useAuthStore();
  if (role === 'Admin' || role === 'SuperAdmin') {
    return <Constraints />;
  }
  if (role === 'Faculty') {
    return <MyPreferences />;
  }
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [maxDaily, setMaxDaily] = useState(4);
  const [maxConsecutive, setMaxConsecutive] = useState(2);
  const [preferred, setPreferred] = useState<any[]>([]);
  const [unpreferred, setUnpreferred] = useState<any[]>([]);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const times = [
    { start: '09:00', label: '09:00 - 10:00' },
    { start: '10:00', label: '10:00 - 11:00' },
    { start: '11:10', label: '11:10 - 12:10' },
    { start: '12:10', label: '12:10 - 13:10' },
    { start: '14:00', label: '14:00 - 15:00' },
    { start: '15:00', label: '15:00 - 16:00' },
  ];

  useEffect(() => {
    fetchPrefs();
  }, [role, contextId]);

  const fetchPrefs = async () => {
    if (!contextId || role !== 'Faculty') {
      setLoading(false);
      return;
    }
    try {
      const res = await fetchApi(`/preferences/${contextId}`);
      setMaxDaily(res?.max_daily_hours || 4);
      setMaxConsecutive(res?.max_consecutive_hours || 2);
      setPreferred(Array.isArray(res?.preferred_slots) ? res.preferred_slots : []);
      setUnpreferred(Array.isArray(res?.unpreferred_slots) ? res.unpreferred_slots : []);
    } catch (err: any) {
      console.error(err);
      setError('Could not load preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!contextId || role !== 'Faculty') return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await fetchApi(`/preferences/${contextId}`, {
        method: 'PUT',
        body: JSON.stringify({
          max_daily_hours: maxDaily,
          max_consecutive_hours: maxConsecutive,
          preferred_slots: preferred,
          unpreferred_slots: unpreferred
        })
      });
      setSuccess('Preferences saved successfully!');
    } catch (err) {
      console.error(err);
      setError('Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const toggleSlot = (day: string, start: string) => {
    const isPref = preferred.find(s => s.day === day && s.start_time === start);
    const isUnpref = unpreferred.find(s => s.day === day && s.start_time === start);

    if (!isPref && !isUnpref) {
      setPreferred([...preferred, { day, start_time: start }]);
    } else if (isPref) {
      setPreferred(preferred.filter(s => !(s.day === day && s.start_time === start)));
      setUnpreferred([...unpreferred, { day, start_time: start }]);
    } else {
      setUnpreferred(unpreferred.filter(s => !(s.day === day && s.start_time === start)));
    }
  };

  if (role !== 'Faculty') {
    return <div className="p-6 text-on-surface-variant">Only faculty members can access this page.</div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-on-surface mb-2">My Teaching Preferences</h1>
      <p className="text-on-surface-variant mb-8">Set your maximum teaching hours and preferred time slots.</p>

      {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6">{error}</div>}
      {success && <div className="bg-green-50 text-green-600 p-4 rounded-xl mb-6">{success}</div>}

      <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-700">Slot Preferences</h2>
        <div className="flex items-center gap-6 mb-6 text-sm">
          <div className="flex items-center gap-2"><div className="w-4 h-4 bg-surface-container-high border rounded"></div> Neutral</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div> Preferred</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 bg-red-100 border border-red-300 rounded"></div> Unpreferred</div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-container-low">
              <tr>
                <th className="px-4 py-3 font-semibold text-on-surface-variant border-b">Time / Day</th>
                {days.map(d => <th key={d} className="px-4 py-3 font-semibold text-on-surface-variant border-b text-center">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {times.map(t => (
                <tr key={t.start} className="border-b last:border-0 hover:bg-surface-container-low">
                  <td className="px-4 py-3 font-medium text-gray-700">{t.label}</td>
                  {days.map(d => {
                    const isPref = preferred.find(s => s.day === d && s.start_time === t.start);
                    const isUnpref = unpreferred.find(s => s.day === d && s.start_time === t.start);
                    let btnClass = "w-full py-2 rounded-lg transition-colors border text-xs font-medium ";
                    if (isPref) btnClass += "bg-green-100 border-green-300 text-green-800 hover:bg-green-200";
                    else if (isUnpref) btnClass += "bg-red-100 border-red-300 text-red-800 hover:bg-red-200";
                    else btnClass += "bg-surface-container border-outline-variant/30 text-gray-400 hover:bg-surface-container-high";

                    return (
                      <td key={d} className="px-2 py-2 text-center">
                        <button onClick={() => toggleSlot(d, t.start)} className={btnClass}>
                          {isPref ? 'Preferred' : isUnpref ? 'Unpreferred' : 'Neutral'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving || loading} className="px-6 py-3 bg-blue-600 text-on-surface rounded-xl hover:bg-blue-700 font-medium transition-colors shadow-none disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>
    </div>
  );
}
