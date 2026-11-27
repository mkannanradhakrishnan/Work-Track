import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  MessagesSquare,
  MessageSquare,
  Send,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  Briefcase,
  User,
  Users,
  Search,
  ArrowLeft,
  Minus,
  X,
  RotateCw,
  Filter,
  CheckCheck,
  Shield,
  PlusCircle,
  Maximize2
} from 'lucide-react';

export default function ChatBox({ isOpen, onClose, onShowToast }) {
  const { currentUser, isEmployee, activeCompany } = useAuth();

  // Tab State: 'common' | 'private'
  const [activeChatTab, setActiveChatTab] = useState('common');
  const [isMinimized, setIsMinimized] = useState(false);

  // Common room filter: 'all' | 'work_assignment' | 'doubt'
  const [commonFilter, setCommonFilter] = useState('all');

  // Messages list & loading
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Colleague / Users list for private chat
  const [colleagues, setColleagues] = useState([]);
  const [selectedColleague, setSelectedColleague] = useState(null);
  const [colleagueSearch, setColleagueSearch] = useState('');

  // Composer State
  const [composerMode, setComposerMode] = useState('general'); // 'general' | 'work_assignment' | 'doubt'
  const [messageText, setMessageText] = useState('');

  // Work Assignment extra fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('High');
  const [assignedToId, setAssignedToId] = useState('');

  // Doubt extra fields
  const [doubtTopic, setDoubtTopic] = useState('');

  // Clarification inline answer modal/input
  const [resolvingMsgId, setResolvingMsgId] = useState(null);
  const [resolutionText, setResolutionText] = useState('');

  const messagesEndRef = useRef(null);

  const currentUserId = isEmployee ? currentUser?.id : 'admin-01';
  const currentUserName = currentUser?.name || (isEmployee ? `Employee ${currentUser?.id}` : 'HR & Workspace Admin');
  const currentUserRole = isEmployee ? 'employee' : 'admin';
  const compId = activeCompany?.id || 'comp-acme-default';

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load colleagues for private chat & assignment dropdown
  const loadColleagues = async () => {
    try {
      const res = await api.getChatUsers({
        company_id: compId,
        current_user_id: currentUserId
      });
      if (res.success && res.data) {
        setColleagues(res.data);
        if (!assignedToId && res.data.length > 0) {
          setAssignedToId(res.data[0].id);
        }
      }
    } catch (err) {
      console.warn('Failed to load chat colleagues', err);
    }
  };

  // Fetch messages based on active tab and selected colleague
  const fetchMessages = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = {
        company_id: compId,
        type: activeChatTab
      };

      if (activeChatTab === 'private') {
        params.user_id = currentUserId;
        if (selectedColleague) {
          params.with_user_id = selectedColleague.id;
        }
      }

      if (activeChatTab === 'common' && commonFilter !== 'all') {
        params.category = commonFilter;
      }

      const res = await api.getChatMessages(params);
      if (res.success && res.data) {
        setMessages(res.data);
      }
    } catch (err) {
      console.warn('Failed to load chat messages', err);
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (isOpen) {
      loadColleagues();
      fetchMessages();
    }
  }, [isOpen, activeChatTab, selectedColleague, commonFilter, compId]);

  // Periodic polling for live updates
  useEffect(() => {
    if (!isOpen || isMinimized) return;
    const interval = setInterval(() => {
      fetchMessages(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [isOpen, isMinimized, activeChatTab, selectedColleague, commonFilter, compId]);

  // Scroll on new messages
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages.length, activeChatTab, selectedColleague]);

  // Handle Send Message
  const handleSendMessage = async (e) => {
    e?.preventDefault();

    if (composerMode === 'general' && !messageText.trim()) return;
    if (composerMode === 'work_assignment' && (!taskTitle.trim() || !messageText.trim())) {
      onShowToast?.('Please specify a Task Title and Instructions for the work assignment.', 'error');
      return;
    }
    if (composerMode === 'doubt' && (!doubtTopic.trim() || !messageText.trim())) {
      onShowToast?.('Please enter the Doubt Topic and Question details.', 'error');
      return;
    }

    const assignedColleague = colleagues.find(c => c.id === assignedToId);

    const payload = {
      type: activeChatTab,
      category: composerMode,
      company_id: compId,
      sender_id: currentUserId,
      sender_name: currentUserName,
      sender_role: currentUserRole,
      content: messageText.trim()
    };

    if (activeChatTab === 'private') {
      if (!selectedColleague) {
        onShowToast?.('Please select a colleague to send a private message.', 'error');
        return;
      }
      payload.receiver_id = selectedColleague.id;
      payload.receiver_name = selectedColleague.name;
    }

    if (composerMode === 'work_assignment') {
      payload.task_title = taskTitle.trim();
      payload.priority = taskPriority;
      payload.assigned_to = assignedToId || (selectedColleague ? selectedColleague.id : null);
      payload.assigned_to_name = assignedColleague ? assignedColleague.name : (selectedColleague ? selectedColleague.name : 'Team Member');
      payload.task_status = 'Pending';
    }

    if (composerMode === 'doubt') {
      payload.doubt_topic = doubtTopic.trim();
      payload.is_resolved = false;
    }

    try {
      const res = await api.sendChatMessage(payload);
      if (res.success && res.data) {
        setMessages(prev => [...prev, res.data]);
        setMessageText('');
        setTaskTitle('');
        setDoubtTopic('');
        setComposerMode('general');
        onShowToast?.(
          composerMode === 'work_assignment'
            ? `Work assignment dispatched to ${payload.assigned_to_name}!`
            : composerMode === 'doubt'
            ? 'Question posted for team clarification!'
            : 'Message sent!'
        );
        fetchMessages(true);
      }
    } catch (err) {
      onShowToast?.(err.message || 'Failed to send message', 'error');
    }
  };

  // Handle Update Task Status (Pending -> In Progress -> Completed)
  const handleUpdateTaskStatus = async (msgId, newStatus) => {
    try {
      const res = await api.updateChatMessage(msgId, {
        task_status: newStatus,
        resolved_by: currentUserName
      });
      if (res.success && res.data) {
        setMessages(prev => prev.map(m => m.id === msgId ? res.data : m));
        onShowToast?.(`Task status updated to "${newStatus}"!`);
      }
    } catch (err) {
      onShowToast?.('Failed to update task status', 'error');
    }
  };

  // Handle Resolve Doubt
  const handleResolveDoubt = async (msgId) => {
    if (!resolutionText.trim()) {
      onShowToast?.('Please write the clarification answer.', 'error');
      return;
    }
    try {
      const res = await api.updateChatMessage(msgId, {
        is_resolved: true,
        resolution: resolutionText.trim(),
        resolved_by: currentUserName
      });
      if (res.success && res.data) {
        setMessages(prev => prev.map(m => m.id === msgId ? res.data : m));
        setResolvingMsgId(null);
        setResolutionText('');
        onShowToast?.('Doubt clarified and marked resolved!');
      }
    } catch (err) {
      onShowToast?.('Failed to resolve doubt', 'error');
    }
  };

  // Filtered colleagues for private chat selection
  const filteredColleagues = colleagues.filter(c =>
    c.name.toLowerCase().includes(colleagueSearch.toLowerCase()) ||
    c.designation?.toLowerCase().includes(colleagueSearch.toLowerCase()) ||
    c.department?.toLowerCase().includes(colleagueSearch.toLowerCase()) ||
    c.id.toLowerCase().includes(colleagueSearch.toLowerCase())
  );

  if (!isOpen) return null;

  // Minimized state pill docked right below top navigation bar
  if (isMinimized) {
    return (
      <div className="fixed top-16 right-4 sm:right-6 z-40 animate-in fade-in zoom-in-95">
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-xs shadow-xl shadow-blue-500/25 hover:from-blue-500 hover:to-indigo-500 transition-all border border-blue-400/30"
        >
          <MessagesSquare className="w-4 h-4" />
          <span>Team Chat & Work Hub</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <Maximize2 className="w-3.5 h-3.5 ml-1 opacity-80" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed top-16 right-4 sm:right-6 z-40 w-[440px] max-w-[calc(100vw-32px)] h-[580px] max-h-[calc(100vh-80px)] bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-[#223147] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200 backdrop-blur-md">
      
      {/* 1. Header Bar */}
      <div className="px-4 py-3 bg-slate-50 dark:bg-[#080D1A] border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <MessagesSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                Team Chat & Work Hub
              </h3>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Live
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {activeCompany?.name || 'Workspace'} • Assign works & clarify doubts
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => { setRefreshing(true); fetchMessages(); }}
            title="Refresh messages"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            title="Minimize chat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close chat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Chat Navigation Tabs (Common Feed vs Private 1-on-1) */}
      <div className="flex border-b border-slate-200 dark:border-[#1E293B] bg-slate-100/70 dark:bg-[#0B101D] p-1 text-xs font-semibold shrink-0">
        <button
          type="button"
          onClick={() => setActiveChatTab('common')}
          className={`flex-1 py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            activeChatTab === 'common'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Common Room</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveChatTab('private')}
          className={`flex-1 py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
            activeChatTab === 'private'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Private Chat</span>
          {selectedColleague && (
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-900/60 text-indigo-200 truncate max-w-[80px]">
              {selectedColleague.name.split(' ')[0]}
            </span>
          )}
        </button>
      </div>

      {/* 3. Sub-header & Filter Options */}
      {activeChatTab === 'common' ? (
        <div className="px-3 py-1.5 bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between text-[11px] shrink-0">
          <span className="text-slate-400 font-medium flex items-center gap-1">
            <Filter className="w-3 h-3 text-blue-400" />
            Filter:
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCommonFilter('all')}
              className={`px-2 py-0.5 rounded-full font-medium transition-colors ${
                commonFilter === 'all'
                  ? 'bg-blue-500/20 text-blue-400 font-bold border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setCommonFilter('work_assignment')}
              className={`px-2 py-0.5 rounded-full font-medium flex items-center gap-1 transition-colors ${
                commonFilter === 'work_assignment'
                  ? 'bg-purple-500/20 text-purple-400 font-bold border border-purple-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Briefcase className="w-2.5 h-2.5" />
              Works
            </button>
            <button
              onClick={() => setCommonFilter('doubt')}
              className={`px-2 py-0.5 rounded-full font-medium flex items-center gap-1 transition-colors ${
                commonFilter === 'doubt'
                  ? 'bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <HelpCircle className="w-2.5 h-2.5" />
              Doubts
            </button>
          </div>
        </div>
      ) : (
        /* Private Chat Colleague Header / Back Button */
        <div className="px-3 py-2 bg-slate-50 dark:bg-[#070B14] border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between text-xs shrink-0">
          {selectedColleague ? (
            <div className="flex items-center justify-between w-full">
              <button
                type="button"
                onClick={() => setSelectedColleague(null)}
                className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 text-[11px] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Colleagues</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-800 dark:text-white">
                  {selectedColleague.name}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-400">
                  {selectedColleague.designation || 'Staff'}
                </span>
              </div>
            </div>
          ) : (
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={colleagueSearch}
                onChange={(e) => setColleagueSearch(e.target.value)}
                placeholder="Search colleague to chat with..."
                className="w-full pl-8 pr-3 py-1 bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}
        </div>
      )}

      {/* 4. Main Body: Messages Stream OR Colleague Selector */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeChatTab === 'private' && !selectedColleague ? (
          /* Colleague Selector List */
          <div className="space-y-1.5">
            <p className="text-[11px] text-slate-400 px-1 font-medium">
              Select a colleague or supervisor to assign work or clarify doubts:
            </p>
            {filteredColleagues.map((colleague) => (
              <button
                key={colleague.id}
                type="button"
                onClick={() => setSelectedColleague(colleague)}
                className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-[#111A2E] border border-slate-200/80 dark:border-[#1E293B] hover:border-indigo-500/50 hover:bg-slate-100 dark:hover:bg-[#162238] flex items-center justify-between text-left transition-all group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    style={{ backgroundColor: colleague.avatar_color || '#3B82F6' }}
                    className="w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm"
                  >
                    {colleague.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                  </div>
                  <div className="min-w-0 pr-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {colleague.name}
                      </p>
                      {colleague.role === 'admin' && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">
                      {colleague.designation} • {colleague.department}
                    </p>
                    {colleague.last_message && (
                      <p className="text-[10px] text-slate-500 truncate mt-0.5 italic">
                        "{colleague.last_message.content}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-indigo-400 group-hover:text-indigo-300 font-semibold shrink-0">
                  <span>Chat</span>
                  <MessageSquare className="w-3.5 h-3.5" />
                </div>
              </button>
            ))}
            {filteredColleagues.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-xs">
                No colleagues matching "{colleagueSearch}".
              </div>
            )}
          </div>
        ) : (
          /* Message Stream */
          <>
            {loading && messages.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-xs text-slate-400 gap-2">
                <RotateCw className="w-4 h-4 animate-spin text-blue-500" />
                <span>Loading messages...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center py-12 px-4 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-2">
                  <MessagesSquare className="w-6 h-6" />
                </div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {activeChatTab === 'common' ? 'Welcome to Common Team Chat!' : `No messages with ${selectedColleague?.name} yet`}
                </h4>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  {activeChatTab === 'common'
                    ? 'Use this room to assign works, clarify doubts with colleagues, or share team announcements.'
                    : 'Start a direct 1-on-1 private conversation to assign specific tasks or resolve doubts.'}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isCurrentUser = msg.sender_id === currentUserId;
                const isWork = msg.category === 'work_assignment';
                const isDoubt = msg.category === 'doubt';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} space-y-1`}
                  >
                    {/* Sender Identity Header */}
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {isCurrentUser ? 'You' : msg.sender_name}
                      </span>
                      {msg.sender_role === 'admin' && (
                        <span className="px-1 py-0.2 rounded text-[8px] font-bold bg-purple-500/20 text-purple-300">
                          Admin
                        </span>
                      )}
                      <span>•</span>
                      <span>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* CARD 1: Work Assignment Card */}
                    {isWork ? (
                      <div className="w-full max-w-[370px] rounded-xl bg-gradient-to-br from-purple-950/40 to-indigo-950/30 border border-purple-500/30 p-3 text-xs shadow-md space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-bold text-purple-300">
                            <Briefcase className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span className="uppercase tracking-wider text-[10px]">Work Assignment</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            msg.priority === 'Urgent'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : msg.priority === 'High'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}>
                            {msg.priority} Priority
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                            {msg.task_title}
                          </h4>
                          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                            {msg.content}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-purple-500/20 flex items-center justify-between text-[10px]">
                          <span className="text-slate-400">
                            Assignee: <strong className="text-purple-300">{msg.assigned_to_name || 'Team'}</strong>
                          </span>
                          <span className={`px-2 py-0.5 rounded font-bold ${
                            msg.task_status === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : msg.task_status === 'In Progress'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {msg.task_status || 'Pending'}
                          </span>
                        </div>

                        {/* Status update actions for assignee or admin */}
                        <div className="flex items-center justify-end gap-1.5 pt-1">
                          {msg.task_status !== 'In Progress' && msg.task_status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateTaskStatus(msg.id, 'In Progress')}
                              className="px-2 py-1 rounded-lg bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white text-[10px] font-semibold border border-blue-500/30 transition-colors"
                            >
                              Start Working
                            </button>
                          )}
                          {msg.task_status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateTaskStatus(msg.id, 'Completed')}
                              className="px-2 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[10px] font-semibold border border-emerald-500/30 flex items-center gap-1 transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </div>
                    ) : isDoubt ? (
                      /* CARD 2: Doubt / Clarification Card */
                      <div className="w-full max-w-[370px] rounded-xl bg-gradient-to-br from-amber-950/30 to-slate-900/40 border border-amber-500/30 p-3 text-xs shadow-md space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-bold text-amber-400">
                            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                            <span className="uppercase tracking-wider text-[10px]">Doubt Clarification</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            msg.is_resolved
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {msg.is_resolved ? '✅ Clarified' : '❓ Open Doubt'}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-amber-200 text-xs">
                            {msg.doubt_topic}
                          </h4>
                          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                            {msg.content}
                          </p>
                        </div>

                        {/* Resolved Clarification Banner */}
                        {msg.is_resolved && (
                          <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-[11px] space-y-0.5">
                            <div className="flex items-center gap-1 font-bold text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Clarified by {msg.resolved_by || 'Team'}:</span>
                            </div>
                            <p className="italic text-slate-200">{msg.resolution}</p>
                          </div>
                        )}

                        {/* Action to resolve / clarify */}
                        {!msg.is_resolved && (
                          <div>
                            {resolvingMsgId === msg.id ? (
                              <div className="space-y-1.5 pt-1">
                                <textarea
                                  rows={2}
                                  value={resolutionText}
                                  onChange={(e) => setResolutionText(e.target.value)}
                                  placeholder="Write answer or clarification..."
                                  className="w-full p-2 bg-[#070B14] border border-[#24334B] rounded-lg text-white text-[11px] focus:outline-none focus:border-amber-500"
                                />
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setResolvingMsgId(null)}
                                    className="px-2 py-1 rounded text-[10px] text-slate-400 hover:text-white"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleResolveDoubt(msg.id)}
                                    className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[10px] shadow-sm"
                                  >
                                    Submit Clarification
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResolvingMsgId(msg.id);
                                    setResolutionText('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-600/30 hover:bg-amber-600 text-amber-300 hover:text-white text-[10px] font-semibold border border-amber-500/30 transition-colors"
                                >
                                  Clarify / Answer
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* CARD 3: Standard Chat Bubble */
                      <div
                        className={`max-w-[320px] rounded-2xl px-3 py-2 text-xs leading-relaxed shadow-sm ${
                          isCurrentUser
                            ? 'bg-blue-600 text-white rounded-tr-none'
                            : 'bg-slate-100 dark:bg-[#162238] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-[#223147] rounded-tl-none'
                        }`}
                      >
                        {msg.content}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* 5. Composer Section (only visible if in common room OR a private colleague is selected) */}
      {(activeChatTab === 'common' || (activeChatTab === 'private' && selectedColleague)) && (
        <div className="p-3 bg-slate-50 dark:bg-[#080D1A] border-t border-slate-200 dark:border-[#1E293B] space-y-2 shrink-0">
          
          {/* Mode Selector Pills: General Message | Assign Work | Clarify Doubt */}
          <div className="flex items-center gap-1.5 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setComposerMode('general')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors ${
                composerMode === 'general'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('work_assignment')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors ${
                composerMode === 'work_assignment'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white'
              }`}
            >
              <Briefcase className="w-3 h-3" />
              <span>+ Assign Work</span>
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('doubt')}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors ${
                composerMode === 'doubt'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-white'
              }`}
            >
              <HelpCircle className="w-3 h-3" />
              <span>? Ask Doubt</span>
            </button>
          </div>

          {/* Conditional Form Fields for Work Assignment */}
          {composerMode === 'work_assignment' && (
            <div className="p-2.5 rounded-xl bg-purple-950/25 border border-purple-500/30 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Task Title (e.g. Audit Shift Schedule)"
                  className="flex-1 px-2.5 py-1.5 bg-[#070B14] border border-[#24334B] rounded-lg text-white text-xs placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className="px-2 py-1.5 bg-[#070B14] border border-[#24334B] rounded-lg text-purple-300 font-semibold text-xs focus:outline-none"
                >
                  <option value="Normal">Normal</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              {activeChatTab === 'common' && (
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Assign Task To:</label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#070B14] border border-[#24334B] rounded-lg text-white text-xs focus:outline-none focus:border-purple-500"
                  >
                    {colleagues.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.designation || c.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Conditional Form Fields for Doubt */}
          {composerMode === 'doubt' && (
            <div className="p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/30 space-y-2 text-xs">
              <input
                type="text"
                required
                value={doubtTopic}
                onChange={(e) => setDoubtTopic(e.target.value)}
                placeholder="Doubt Topic (e.g. Overtime calculation for holiday shift)"
                className="w-full px-2.5 py-1.5 bg-[#070B14] border border-[#24334B] rounded-lg text-white text-xs placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {/* Input text & send button */}
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={
                composerMode === 'work_assignment'
                  ? 'Task instructions / details...'
                  : composerMode === 'doubt'
                  ? 'Describe your question in detail...'
                  : activeChatTab === 'common'
                  ? 'Message team room...'
                  : `Message ${selectedColleague?.name?.split(' ')[0]}...`
              }
              className="flex-1 px-3 py-2 bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-[#223147] rounded-xl text-slate-900 dark:text-white placeholder-slate-400 text-xs focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!messageText.trim() && !taskTitle.trim() && !doubtTopic.trim()}
              className={`p-2 rounded-xl text-white font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                composerMode === 'work_assignment'
                  ? 'bg-purple-600 hover:bg-purple-500 shadow-lg shadow-purple-600/30'
                  : composerMode === 'doubt'
                  ? 'bg-amber-600 hover:bg-amber-500 shadow-lg shadow-amber-600/30'
                  : 'bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
