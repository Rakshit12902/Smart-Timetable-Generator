import React, { useState, useEffect } from 'react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';
import SuperAdminDashboard from './SuperAdminDashboard';
import DepartmentAdminDashboard from './DepartmentAdminDashboard';
import FacultyDashboard from './faculty/FacultyDashboard';
import StudentToday from './student/StudentToday';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, Sector
} from 'recharts';
import { LayoutDashboard, Users, DoorOpen, CalendarCheck, RefreshCw, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const { role } = useAuthStore();
  if (role === 'SuperAdmin') {
    return <SuperAdminDashboard />;
  }

  if (role === 'Admin') {
    return <DepartmentAdminDashboard />;
  }
  
  if (role === 'Faculty') {
    return <FacultyDashboard />;
  }
  
  if (role === 'Student') {
    return <StudentToday />;
  }

  if (!role) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return <FallbackDashboard />;
}

function FallbackDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  const renderActiveShape = (props: any) => {
    const RADIAN = Math.PI / 180;
    const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
    const sin = Math.sin(-RADIAN * midAngle);
    const cos = Math.cos(-RADIAN * midAngle);
    const sx = cx + (outerRadius + 10) * cos;
    const sy = cy + (outerRadius + 10) * sin;
    const mx = cx + (outerRadius + 30) * cos;
    const my = cy + (outerRadius + 30) * sin;
    const ex = mx + (cos >= 0 ? 1 : -1) * 22;
    const ey = my;
    const textAnchor = cos >= 0 ? 'start' : 'end';

    return (
      <g>
        <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="font-bold text-lg">
          {payload.faculty_name.split(' ')[0]}
        </text>
        <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 8} startAngle={startAngle} endAngle={endAngle} fill={fill} />
        <Sector cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle} innerRadius={outerRadius + 10} outerRadius={outerRadius + 12} fill={fill} />
        <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
        <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
        <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#333" fontSize={12} fontWeight={600}>{`${value} Hrs`}</text>
        <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#999" fontSize={11}>{`(${(percent * 100).toFixed(0)}%)`}</text>
      </g>
    );
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const analytics = await fetchApi('/analytics/');
      setData(analytics);
    } catch (err: any) {
      console.error(err);
      setError("Failed to load analytics dashboard.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Gathering insights...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center gap-2 p-6 bg-red-50 text-red-700 rounded-2xl border border-red-200">
        <AlertCircle className="w-6 h-6 flex-shrink-0" />
        <p className="font-medium">{error || "Failed to load data"}</p>
      </div>
    );
  }

  // Colors for charts
  const COLORS = ['#4f46e5', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6'];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Analytics Dashboard</h1>
          <p className="text-on-surface-variant mt-1">Resource utilization and faculty workload insights.</p>
        </div>
        <button 
          onClick={loadData}
          className="p-2.5 bg-surface-container border border-outline-variant/30 text-on-surface-variant rounded-xl hover:bg-surface-container-low transition-colors shadow-none"
          title="Refresh Data"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 relative z-10">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Scheduled Classes</p>
            <p className="text-2xl font-black text-on-surface">{data.summary.total_classes}</p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-tertiary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-tertiary/20 text-tertiary flex items-center justify-center shrink-0 relative z-10">
            <Users className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Total Faculty</p>
            <p className="text-2xl font-black text-on-surface">{data.summary.total_faculty}</p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 relative z-10">
            <DoorOpen className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Active Rooms</p>
            <p className="text-2xl font-black text-on-surface">{data.summary.total_rooms}</p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-error/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-error/20 text-error flex items-center justify-center shrink-0 relative z-10">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Pending Swaps</p>
            <p className="text-2xl font-black text-on-surface">{data.summary.pending_swaps}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Room Occupancy Chart */}
        <div className="bg-surface-container p-6 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/30">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-on-surface">Room Occupancy (%)</h2>
            <p className="text-sm text-on-surface-variant">Percentage of weekly capacity utilized.</p>
          </div>
          
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.room_occupancy} margin={{ top: 20, right: 30, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOccupancyBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.9} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.6} />
                  <XAxis 
                    dataKey="room_name" 
                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} 
                    axisLine={false} 
                    tickLine={false} 
                    dy={12} 
                    minTickGap={15}
                  />
                  <YAxis 
                    tickFormatter={(value) => `${value}%`}
                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} 
                    axisLine={false} 
                    tickLine={false} 
                    domain={[0, 100]} 
                    dx={-10}
                  />
                  <RechartsTooltip 
                    cursor={{ fill: '#334155', opacity: 0.2 }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #1e293b', backgroundColor: '#0f172a', boxShadow: '0 8px 16px -4px rgb(0 0 0 / 0.5)', padding: '12px' }}
                    formatter={(value: any) => [`${Number(value).toFixed(1)}%`, 'Occupancy']}
                    labelStyle={{ color: '#f1f5f9', fontWeight: 600, marginBottom: '4px' }}
                    itemStyle={{ color: '#3b82f6' }}
                  />
                  <Bar 
                    dataKey="occupancy" 
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                    animationDuration={1500}
                  >
                    {data.room_occupancy.map((entry: any, index: number) => {
                      let fill = '#3b82f6'; // Default (e.g. Classroom)
                      const type = (entry.room_type || '').toLowerCase();
                      if (type.includes('lab')) fill = '#8b5cf6'; // Purple for Labs
                      else if (type.includes('seminar') || type.includes('hall')) fill = '#f59e0b'; // Amber for Seminar Halls
                      
                      return <Cell key={`cell-${index}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 text-[11px] font-bold text-on-surface-variant tracking-wide">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-blue-500"></span> Classrooms</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-purple-500"></span> Labs</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-500"></span> Seminar Halls</div>
          </div>
        </div>

        {/* Faculty Workload Chart */}
        <div className="bg-surface-container p-6 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/30">
          <div className="mb-2">
            <h2 className="text-lg font-bold text-on-surface">Faculty Workload Distribution</h2>
            <p className="text-sm text-on-surface-variant">Total weekly teaching hours per faculty.</p>
          </div>
          
          <div className="h-[320px] w-full flex justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 20 }}>
                <Pie
                  data={data.faculty_workload}
                  cx="50%"
                  cy="50%"
                  innerRadius={75}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="hours"
                  nameKey="faculty_name"
                  onMouseEnter={onPieEnter}
                >
                  {data.faculty_workload.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: any) => [`${value} Hours`, 'Workload']}
                />
                <Legend 
                  layout="horizontal" 
                  verticalAlign="bottom" 
                  align="center"
                  wrapperStyle={{ fontSize: '11px', fontWeight: 600, color: '#4b5563', paddingTop: '20px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
