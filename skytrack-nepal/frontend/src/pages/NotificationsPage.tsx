import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  BellOff,
  Mail,
  Phone,
  Globe,
  Shield,
  Clock,
  Plane,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Save,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Vibrate,
  VibrateOff,
  User,
  Settings,
  HelpCircle,
  Info,
  Moon,
  Sun,
  Calendar,
  MessageSquare,
  Wifi,
  Battery,
  Globe as GlobeIcon,
  Smartphone,
  Monitor,
  Tablet,
  ToggleLeft,
  ToggleRight,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Trash2,
  Edit,
  Copy,
  Check,
  X,
  ArrowDown,
  ArrowUp,
  Search,
  Filter,
  MoreVertical,
  Star,
  Tag,
  Percent,
  DollarSign,
  TrendingUp,
  TrendingDown,
  BarChart2,
  LineChart,
  Calendar as CalendarIcon,
  ExternalLink,
  Download,
  Lock,
  CreditCard,
  HelpCircle as HelpCircleIcon,
  MessageSquare as MessageSquareIcon,
  Phone as PhoneIcon,
  Mail as MailIcon,
  Building2,
  MapPin as MapPinIcon,
  ArrowLeft as ArrowLeftIcon,
  RotateCcw as RotateCcwIcon,
  Check as CheckIcon,
  X as XIcon,
  Timer,
  AlertOctagon,
  Car,
  Bus,
  Bike,
  Navigation,
  Home,
  Briefcase,
  Coffee,
  Wifi as WifiIcon,
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  Zap,
  Sun as SunIcon,
  Moon as MoonIcon,
  Cloud,
  Droplets,
  Wind,
  Thermometer,
  Compass,
  Route,
  Flag,
  Target,
  Circle,
  Square,
  Triangle,
  Diamond,
  Hexagon,
  Bookmark,
  BookmarkCheck,
  Bell as BellIcon,
  BellOff as BellOffIcon,
  Trash2 as Trash2Icon,
  Edit as EditIcon,
  Plus as PlusIcon,
  Filter as FilterIcon,
  SortAsc,
  SortDesc,
  Archive,
  Clock as ClockIcon,
  MapPin as MapPinSolid,
  UserCheck,
  UserPlus,
  Settings as SettingsIcon,
  MoreVertical as MoreVerticalIcon,
  Share2,
  FileText,
  QrCode,
  Ticket,
  Tag as TagIcon,
} from 'lucide-react';
import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { api } from '@/utils/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';

interface NotificationPreference {
  id: string;
  category: string;
  channel: 'email' | 'sms' | 'push' | 'in_app';
  enabled: boolean;
  priority: 'low' | 'normal' | 'high' | 'critical';
  conditions: Record<string, boolean | undefined>;
}

interface NotificationTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  channels: string[];
  variables: string[];
}

interface NotificationHistory {
  id: string;
  title: string;
  message: string;
  category: string;
  channel: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  sent_at: string;
  read_at: string | null;
  flight_id: string | null;
  metadata: Record<string, unknown>;
}

interface DeviceToken {
  id: string;
  device_type: 'ios' | 'android' | 'web';
  device_name: string;
  browser: string | null;
  os: string | null;
  last_active: string;
  push_enabled: boolean;
  created_at: string;
}

interface QuietHours {
  enabled: boolean;
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  timezone: string;
  days: number[]; // 0-6, Sunday=0
}

interface NotificationSettings {
  preferences: NotificationPreference[];
  templates: NotificationTemplate[];
  history: NotificationHistory[];
  devices: DeviceToken[];
  quiet_hours: QuietHours;
  global_enabled: boolean;
  marketing_opt_in: boolean;
  security_alerts: boolean;
}

const categoryConfig: Record<string, { label: string; icon: React.ReactNode; color: string; description: string }> = {
  flight_updates: { label: 'Flight Updates', icon: <Plane className="w-4 h-4" />, color: 'text-sky-400', description: 'Departure, arrival, delays, gate changes, cancellations' },
  check_in: { label: 'Check-in Reminders', icon: <Clock className="w-4 h-4" />, color: 'text-amber-400', description: 'Online check-in opening, baggage drop deadlines' },
  booking: { label: 'Booking Confirmations', icon: <CheckCircle className="w-4 h-4" />, color: 'text-emerald-400', description: 'Booking confirmations, e-tickets, itinerary changes' },
  price_alerts: { label: 'Price Alerts', icon: <DollarSign className="w-4 h-4" />, color: 'text-violet-400', description: 'Fare drops, price predictions, deal notifications' },
  arrival: { label: 'Arrival Planning', icon: <MapPin className="w-4 h-4" />, color: 'text-rose-400', description: 'Weather, transport, immigration, baggage claim info' },
  journey: { label: 'Journey Updates', icon: <Flag className="w-4 h-4" />, color: 'text-indigo-400', description: 'Multi-flight journey status, connection alerts' },
  security: { label: 'Security Alerts', icon: <Shield className="w-4 h-4" />, color: 'text-red-400', description: 'Account security, login alerts, suspicious activity' },
  marketing: { label: 'Promotions & News', icon: <Tag className="w-4 h-4" />, color: 'text-pink-400', description: 'Special offers, airline news, travel tips' },
};

const channelConfig: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  email: { label: 'Email', icon: <Mail className="w-4 h-4" />, color: 'text-blue-400' },
  sms: { label: 'SMS', icon: <Phone className="w-4 h-4" />, color: 'text-green-400' },
  push: { label: 'Push', icon: <Bell className="w-4 h-4" />, color: 'text-orange-400' },
  in_app: { label: 'In-App', icon: <MessageSquare className="w-4 h-4" />, color: 'text-purple-400' },
};

const priorityConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  low: { label: 'Low', color: 'text-slate-400', bgColor: 'bg-slate-500/10 border-slate-500/20' },
  normal: { label: 'Normal', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20' },
  high: { label: 'High', color: 'text-amber-400', bgColor: 'bg-amber-500/10 border-amber-500/20' },
  critical: { label: 'Critical', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20' },
};

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  sent: { label: 'Sent', color: 'text-sky-400', bgColor: 'bg-sky-500/10 border-sky-500/20', icon: <Plane className="w-3 h-3" /> },
  delivered: { label: 'Delivered', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle className="w-3 h-3" /> },
  read: { label: 'Read', color: 'text-violet-400', bgColor: 'bg-violet-500/10 border-violet-500/20', icon: <CheckIcon className="w-3 h-3" /> },
  failed: { label: 'Failed', color: 'text-red-400', bgColor: 'bg-red-500/10 border-red-500/20', icon: <XCircle className="w-3 h-3" /> },
};

const deviceTypeIcons: Record<string, React.ReactNode> = {
  ios: <Smartphone className="w-5 h-5" />,
  android: <Smartphone className="w-5 h-5" />,
  web: <Monitor className="w-5 h-5" />,
};

export function NotificationsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = React.useState<'preferences' | 'history' | 'devices' | 'settings'>('preferences');
  const [expandedCategories, setExpandedCategories] = React.useState<string[]>(['flight_updates', 'check_in', 'booking']);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterChannel, setFilterChannel] = React.useState<string>('all');
  const [filterStatus, setFilterStatus] = React.useState<string>('all');

  const { data: settingsData, isLoading, refetch } = useQuery<NotificationSettings>({
    queryKey: ['notification-settings'],
    queryFn: () => api.notifications.getSettings(),
    staleTime: 60000,
  });

  const updatePreferenceMutation = useMutation({
    mutationFn: (data: { id: string; enabled: boolean; priority?: string; conditions?: Record<string, boolean | undefined> }) =>
      api.notifications.updatePreference(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast.success('Preference updated');
    },
    onError: () => toast.error('Failed to update preference'),
  });

  const updateQuietHoursMutation = useMutation({
    mutationFn: (data: Partial<QuietHours>) => api.notifications.updateQuietHours(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast.success('Quiet hours updated');
    },
    onError: () => toast.error('Failed to update quiet hours'),
  });

  const updateGlobalSettingsMutation = useMutation({
    mutationFn: (data: { global_enabled?: boolean; marketing_opt_in?: boolean; security_alerts?: boolean }) =>
      api.notifications.updateGlobalSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast.success('Settings updated');
    },
    onError: () => toast.error('Failed to update settings'),
  });

  const removeDeviceMutation = useMutation({
    mutationFn: (id: string) => api.notifications.removeDevice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast.success('Device removed');
    },
    onError: () => toast.error('Failed to remove device'),
  });

  const preferences = settingsData?.preferences || [];
  const history = settingsData?.history || [];
  const devices = settingsData?.devices || [];
  const quietHours = settingsData?.quiet_hours || { enabled: false, start_time: '22:00', end_time: '08:00', timezone: 'Asia/Kathmandu', days: [0,1,2,3,4,5,6] };
  const globalEnabled = settingsData?.global_enabled ?? true;
  const marketingOptIn = settingsData?.marketing_opt_in ?? false;
  const securityAlerts = settingsData?.security_alerts ?? true;

  const categories = Object.keys(categoryConfig);
  const allChannels = ['email', 'sms', 'push', 'in_app'] as const;

  const getPreferencesForCategory = (category: string) => {
    return preferences.filter(p => p.category === category);
  };

  const isCategoryEnabled = (category: string) => {
    const prefs = getPreferencesForCategory(category);
    return prefs.some(p => p.enabled);
  };

  const toggleCategory = (category: string, enabled: boolean) => {
    const prefs = getPreferencesForCategory(category);
    prefs.forEach(p => {
      updatePreferenceMutation.mutate({ id: p.id, enabled });
    });
  };

  const toggleChannel = (category: string, channel: string, enabled: boolean) => {
    const pref = preferences.find(p => p.category === category && p.channel === channel);
    if (pref) {
      updatePreferenceMutation.mutate({ id: pref.id, enabled });
    }
  };

  const togglePriority = (prefId: string, currentPriority: string) => {
    const priorities = ['low', 'normal', 'high', 'critical'] as const;
    const currentIndex = priorities.indexOf(currentPriority as (typeof priorities)[number]);
    const nextPriority = priorities[(currentIndex + 1) % priorities.length];
    updatePreferenceMutation.mutate({ id: prefId, enabled: true, priority: nextPriority });
  };

  if (isLoading && !settingsData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto text-sky-400 animate-spin mb-4" />
          <h3 className="text-xl font-semibold text-white">Loading Notification Settings...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-semibold text-white">Notifications</h1>
              <span className="px-2 py-0.5 text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded-full">
                {history.filter(h => h.status === 'sent' || h.status === 'delivered').length} unread
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => refetch()} icon={<RotateCcwIcon className="w-4 h-4" />} disabled={isLoading}>
                Refresh
              </Button>
              <Button variant="primary" size="sm" icon={<Save className="w-4 h-4" />} disabled={true}>
                Save All
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Global Settings Banner */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card variant="outlined" padding="lg" className="bg-slate-900/30 border-slate-800/50">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <Bell className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Global Notification Controls</h3>
                    <p className="text-sm text-slate-400">Master switches for all notification delivery</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-3">
                    <Label className="text-sm text-slate-300">All Notifications</Label>
                    <Switch
                      checked={globalEnabled}
                      onCheckedChange={checked => updateGlobalSettingsMutation.mutate({ global_enabled: checked })}
                      disabled={updateGlobalSettingsMutation.isPending}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <Label className="text-sm text-slate-300">Security Alerts</Label>
                    <Switch
                      checked={securityAlerts}
                      onCheckedChange={checked => updateGlobalSettingsMutation.mutate({ security_alerts: checked })}
                      disabled={updateGlobalSettingsMutation.isPending}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <Label className="text-sm text-slate-300">Marketing</Label>
                    <Switch
                      checked={marketingOptIn}
                      onCheckedChange={checked => updateGlobalSettingsMutation.mutate({ marketing_opt_in: checked })}
                      disabled={updateGlobalSettingsMutation.isPending}
                    />
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          {/* Tab Navigation */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as typeof activeTab)} className="w-full">
              <TabsList className="grid w-full grid-cols-4 bg-slate-900/30 border border-slate-800/50 rounded-xl p-1">
                <TabsTrigger value="preferences" className="flex items-center justify-center gap-2">
                  <SettingsIcon className="w-4 h-4" />
                  Preferences
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center justify-center gap-2">
                  <History className="w-4 h-4" />
                  History <span className="text-xs bg-slate-700/50 px-2 py-0.5 rounded">{history.length}</span>
                </TabsTrigger>
                <TabsTrigger value="devices" className="flex items-center justify-center gap-2">
                  <Devices className="w-4 h-4" />
                  Devices <span className="text-xs bg-slate-700/50 px-2 py-0.5 rounded">{devices.length}</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center justify-center gap-2">
                  <Settings className="w-4 h-4" />
                  Settings
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </motion.div>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            {/* Preferences Tab */}
            {activeTab === 'preferences' && (
              <motion.div
                key="preferences"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="space-y-4">
                  {categories.map((category, catIndex) => {
                    const config = categoryConfig[category];
                    const prefs = getPreferencesForCategory(category);
                    const isExpanded = expandedCategories.includes(category);

                    return (
                      <motion.div
                        key={category}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * catIndex }}
                      >
                        <Card variant="elevated" padding="none" className="bg-slate-900/60 border-slate-800/50 overflow-hidden">
                          {/* Category Header */}
                          <div
                            className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-800/50 transition-colors"
                            onClick={() => setExpandedCategories(prev =>
                              prev.includes(category)
                                ? prev.filter(c => c !== category)
                                : [...prev, category]
                            )}
                          >
                            <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', config.color + '/20')}>
                              {config.icon}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3">
                                <h3 className="font-semibold text-white">{config.label}</h3>
                                <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border',
                                  isCategoryEnabled(category)
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                    : 'bg-slate-500/10 border-slate-500/20 text-slate-400'
                                )}>
                                  {isCategoryEnabled(category) ? 'Enabled' : 'Disabled'}
                                </span>
                              </div>
                              <p className="text-sm text-slate-400 mt-1">{config.description}</p>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1">
                                {allChannels.map(ch => {
                                  const chConfig = channelConfig[ch];
                                  const isEnabled = prefs.some(p => p.channel === ch && p.enabled);
                                  return (
                                    <div
                                      key={ch}
                                      className={clsx('w-8 h-8 rounded-lg flex items-center justify-center transition-all', isEnabled ? chConfig.color + ' bg-current/10' : 'text-slate-500 bg-slate-800/50')}
                                      title={chConfig.label}
                                    >
                                      {chConfig.icon}
                                    </div>
                                  );
                                })}
                              </div>

                              <Switch
                                checked={isCategoryEnabled(category)}
                                onCheckedChange={checked => toggleCategory(category, checked)}
                                disabled={updatePreferenceMutation.isPending}
                              />

                              <ChevronDown className={clsx('w-5 h-5 text-slate-400 transition-transform', isExpanded && 'rotate-180')} />
                            </div>
                          </div>

                          {/* Expanded Channel Controls */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="border-t border-slate-800/50 bg-slate-950/50"
                              >
                                <div className="p-4 space-y-4">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {allChannels.map(ch => {
                                      const chConfig = channelConfig[ch];
                                      const pref = prefs.find(p => p.channel === ch);
                                      const isEnabled = pref?.enabled ?? false;
                                      const currentPriority = pref?.priority ?? 'normal';

                                      return (
                                        <Card variant="outlined" padding="md" key={ch} className={clsx('bg-slate-900/50 border-slate-700/50 transition-all', isEnabled ? 'border-current/30 bg-current/5' : '')}>
                                          <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                              <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', isEnabled ? chConfig.color + '/20' : 'bg-slate-800/50')}>
                                                {chConfig.icon}
                                              </div>
                                              <span className="font-medium text-white">{chConfig.label}</span>
                                            </div>
                                            <Switch
                                              checked={isEnabled}
                                              onCheckedChange={checked => toggleChannel(category, ch, checked)}
                                              disabled={updatePreferenceMutation.isPending}
                                            />
                                          </div>

                                          {isEnabled && pref && (
                                            <div className="pt-3 border-t border-slate-700/50">
                                              <div className="flex items-center justify-between">
                                                <Label className="text-xs text-slate-400">Priority</Label>
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => togglePriority(pref.id, currentPriority)}
                                                  className={clsx('px-2 py-1 text-xs', priorityConfig[currentPriority].color)}
                                                >
                                                  {priorityConfig[currentPriority].label}
                                                </Button>
                                              </div>

                                              {/* Channel-specific conditions */}
                                              {ch === 'push' && (
                                                <div className="mt-3 space-y-2">
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.sound ?? true} />
                                                    <span>Sound</span>
                                                  </Label>
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.vibration ?? true} />
                                                    <span>Vibration</span>
                                                  </Label>
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.badge ?? true} />
                                                    <span>Badge</span>
                                                  </Label>
                                                </div>
                                              )}

                                              {ch === 'email' && (
                                                <div className="mt-3 space-y-2">
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.html_format ?? true} />
                                                    <span>HTML Format</span>
                                                  </Label>
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.include_attachments ?? false} />
                                                    <span>Include Attachments</span>
                                                  </Label>
                                                </div>
                                              )}

                                              {ch === 'sms' && (
                                                <div className="mt-3 space-y-2">
                                                  <Label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                                    <input type="checkbox" className="w-4 h-4 rounded border-slate-600 text-sky-500 focus:ring-sky-500 bg-slate-800" defaultChecked={pref.conditions?.short_format ?? true} />
                                                    <span>Short Format (160 chars)</span>
                                                  </Label>
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </Card>
                                      );
                                    })}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {/* Filters */}
                <Card variant="outlined" padding="md" className="bg-slate-900/30 border-slate-800/50">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        placeholder="Search notifications..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="pl-10 bg-slate-800/50 border-slate-700/50"
                      />
                    </div>
                    <Select value={filterChannel} onValueChange={setFilterChannel}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                        <SelectValue placeholder="All Channels" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all">All Channels</SelectItem>
                        {allChannels.map(ch => (
                          <SelectItem key={ch} value={ch}>
                            {channelConfig[ch].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="bg-slate-800/50 border-slate-700/50 w-40">
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700">
                        <SelectItem value="all">All Status</SelectItem>
                        {Object.entries(statusConfig).map(([key, config]) => (
                          <SelectItem key={key} value={key}>
                            {config.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </Card>

                {/* History List */}
                {history.length === 0 ? (
                  <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
                    <BellOff className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Notification History</h3>
                    <p className="text-slate-400">Notifications will appear here once you receive them.</p>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {history
                      .filter(h => {
                        if (searchQuery && !h.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
                            !h.message.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                        if (filterChannel !== 'all' && h.channel !== filterChannel) return false;
                        if (filterStatus !== 'all' && h.status !== filterStatus) return false;
                        return true;
                      })
                      .map((notification, index) => (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.02 * index }}
                        >
                          <NotificationHistoryCard notification={notification} />
                        </motion.div>
                      ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Devices Tab */}
            {activeTab === 'devices' && (
              <motion.div
                key="devices"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Registered Devices</h3>
                  <Button variant="outline" size="sm" icon={<PlusIcon className="w-4 h-4" />}>
                    Add Device
                  </Button>
                </div>

                {devices.length === 0 ? (
                  <Card variant="elevated" padding="xl" className="bg-slate-900/60 border-slate-800/50 text-center">
                    <Smartphone className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Registered Devices</h3>
                    <p className="text-slate-400 mb-6">Enable push notifications in your browser or mobile app to register devices.</p>
                    <Button variant="primary" icon={<Bell className="w-4 h-4" />}>
                      Enable Push Notifications
                    </Button>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {devices.map((device, index) => (
                      <motion.div
                        key={device.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 * index }}
                      >
                        <DeviceCard device={device} onRemove={() => removeDeviceMutation.mutate(device.id)} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Quiet Hours */}
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                        <Moon className="w-6 h-6 text-amber-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">Quiet Hours</h3>
                        <p className="text-sm text-slate-400">Suppress non-critical notifications during specified hours</p>
                      </div>
                    </div>
                    <Switch
                      checked={quietHours.enabled}
                      onCheckedChange={checked => updateQuietHoursMutation.mutate({ enabled: checked })}
                      disabled={updateQuietHoursMutation.isPending}
                    />
                  </div>

                  {quietHours.enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <Label className="block text-sm text-slate-300 mb-1">Start Time</Label>
                        <Input
                          type="time"
                          value={quietHours.start_time}
                          onChange={e => updateQuietHoursMutation.mutate({ start_time: e.target.value })}
                          className="bg-slate-800/50 border-slate-700/50"
                        />
                      </div>
                      <div>
                        <Label className="block text-sm text-slate-300 mb-1">End Time</Label>
                        <Input
                          type="time"
                          value={quietHours.end_time}
                          onChange={e => updateQuietHoursMutation.mutate({ end_time: e.target.value })}
                          className="bg-slate-800/50 border-slate-700/50"
                        />
                      </div>
                      <div>
                        <Label className="block text-sm text-slate-300 mb-1">Timezone</Label>
                        <Select value={quietHours.timezone} onValueChange={tz => updateQuietHoursMutation.mutate({ timezone: tz })}>
                          <SelectTrigger className="bg-slate-800/50 border-slate-700/50">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-slate-700">
                            <SelectItem value="Asia/Kathmandu">Kathmandu (UTC+5:45)</SelectItem>
                            <SelectItem value="UTC">UTC</SelectItem>
                            <SelectItem value="Asia/Dubai">Dubai (UTC+4)</SelectItem>
                            <SelectItem value="Asia/Singapore">Singapore (UTC+8)</SelectItem>
                            <SelectItem value="Europe/London">London (UTC+0/+1)</SelectItem>
                            <SelectItem value="America/New_York">New York (UTC-5/-4)</SelectItem>
                            <SelectItem value="America/Los_Angeles">Los Angeles (UTC-8/-7)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="block text-sm text-slate-300 mb-1">Days</Label>
                        <div className="flex flex-wrap gap-2">
                          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
                            <Button
                              key={day}
                              variant={quietHours.days.includes(i) ? 'primary' : 'outline'}
                              size="sm"
                              onClick={() => updateQuietHoursMutation.mutate({
                                days: quietHours.days.includes(i)
                                  ? quietHours.days.filter(d => d !== i)
                                  : [...quietHours.days, i]
                              })}
                            >
                              {day}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </Card>

                {/* Advanced Settings */}
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <h3 className="font-semibold text-white mb-6">Advanced Settings</h3>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Frequency Capping</h4>
                        <p className="text-sm text-slate-400">Limit notifications per hour/day</p>
                      </div>
                      <Button variant="outline" size="sm">Configure</Button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Digest Mode</h4>
                        <p className="text-sm text-slate-400">Group non-urgent notifications into daily digest</p>
                      </div>
                      <Switch
                        checked={false}
                        onCheckedChange={() => {}}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Rich Notifications</h4>
                        <p className="text-sm text-slate-400">Enable images, actions, and interactive content</p>
                      </div>
                      <Switch
                        checked={true}
                        onCheckedChange={() => {}}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Notification Sounds</h4>
                        <p className="text-sm text-slate-400">Custom sounds for different categories</p>
                      </div>
                      <Button variant="outline" size="sm">Manage</Button>
                    </div>
                  </div>
                </Card>

                {/* Data & Privacy */}
                <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50">
                  <h3 className="font-semibold text-white mb-6 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-400" />
                    Data & Privacy
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
                          <Download className="w-5 h-5 text-sky-400" />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">Export Notification Data</h4>
                          <p className="text-sm text-slate-400">Download your notification preferences and history</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />}>
                        Export
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                          <Trash2Icon className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">Clear History</h4>
                          <p className="text-sm text-slate-400">Delete all notification history (preferences preserved)</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="text-red-400 border-red-500/20 hover:bg-red-500/10" icon={<Trash2Icon className="w-4 h-4" />}>
                        Clear
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                          <XCircle className="w-5 h-5 text-red-400" />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">Delete All Data</h4>
                          <p className="text-sm text-slate-400">Permanently delete all notification data and preferences</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="text-red-400 border-red-500/20 hover:bg-red-500/10" icon={<Trash2Icon className="w-4 h-4" />}>
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

// Notification History Card
function NotificationHistoryCard({ notification }: { notification: NotificationHistory }) {
  const config = statusConfig[notification.status];
  const category = categoryConfig[notification.category];
  const channel = channelConfig[notification.channel];

  return (
    <Card variant="outlined" padding="md" className={clsx('bg-slate-900/60 border-slate-700/50 transition-all', notification.status === 'sent' ? 'border-sky-500/30' : '')}>
      <div className="flex items-start gap-4">
        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', category?.color + '/20')}>
          {category?.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h4 className="font-medium text-white">{notification.title}</h4>
              <p className="text-sm text-slate-400 mt-1 line-clamp-2">{notification.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={clsx('px-2 py-0.5 text-xs font-medium rounded-full border', config.bgColor, config.color)}>
                {config.icon} {config.label}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              {category?.icon} {category?.label}
            </span>
            <span className="flex items-center gap-1">
              {channel?.icon} {channel?.label}
            </span>
            <span className="flex items-center gap-1">
              <ClockIcon className="w-3 h-3" />
              {format(parseISO(notification.sent_at), 'MMM d, yyyy h:mm a')}
            </span>
            {notification.read_at && (
              <span className="flex items-center gap-1 text-violet-400">
                <CheckIcon className="w-3 h-3" />
                Read {format(parseISO(notification.read_at), 'MMM d, h:mm a')}
              </span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// Device Card
function DeviceCard({ device, onRemove }: { device: DeviceToken; onRemove: () => void }) {
  const icon = deviceTypeIcons[device.device_type] || <Monitor className="w-5 h-5" />;

  return (
    <Card variant="elevated" padding="lg" className="bg-slate-900/60 border-slate-800/50 h-full">
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center">
          {icon}
        </div>
        <Button variant="ghost" size="sm" onClick={onRemove} icon={<Trash2Icon className="w-4 h-4 text-red-400" />} />
      </div>

      <h3 className="font-semibold text-white mb-1">{device.device_name}</h3>
      <p className="text-sm text-slate-400 mb-4">{device.device_type.toUpperCase()} • {device.browser || 'Unknown Browser'} • {device.os || 'Unknown OS'}</p>

      <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
        <span className="flex items-center gap-1"><ClockIcon className="w-3 h-3" /> Last active: {format(parseISO(device.last_active), 'MMM d, yyyy h:mm a')}</span>
        <span className="flex items-center gap-1"><CalendarIcon className="w-3 h-3" /> Added: {format(parseISO(device.created_at), 'MMM d, yyyy')}</span>
      </div>

      <div className="flex items-center justify-between">
        <span className={clsx('px-2 py-1 text-xs font-medium rounded-full border',
          device.push_enabled
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-slate-500/10 border-slate-500/20 text-slate-400'
        )}>
          {device.push_enabled ? 'Push Enabled' : 'Push Disabled'}
        </span>
        <Button variant="ghost" size="sm" icon={<SettingsIcon className="w-4 h-4" />}>
          Settings
        </Button>
      </div>
    </Card>
  );
}

// Missing component imports
function History({ className }: { className?: string }) {
  return <ClockIcon className={className} />;
}

function Devices({ className }: { className?: string }) {
  return <Smartphone className={className} />;
}