import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { MessageSquare, Send, ArrowLeft, Search, Circle, Paperclip, FileText, X, Check, CheckCheck } from 'lucide-react';
import { chatAPI, uploadAPI } from '@/services/api';
import toast from 'react-hot-toast';
import { getSocket } from '@/lib/socket';

export default function ChatPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const [typingConvId, setTypingConvId] = useState(null);
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const activeConvRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    activeConvRef.current = activeConv;
  }, [activeConv]);

  useEffect(() => {
    fetchConversations();
    if (!user?._id) return;

    const socket = getSocket(user._id);
    if (!socket) return;

    const handleOnlineUsers = (ids) => {
      setOnlineUserIds(new Set((ids || []).map(String)));
    };

    const handleReceiveMessage = (msg) => {
      fetchConversations();
      if (activeConvRef.current && msg?.conversationId === activeConvRef.current._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        chatAPI.markAsRead(activeConvRef.current._id)
          .then(() => window.dispatchEvent(new Event('skillhire:sync-counts')))
          .catch(() => {});
      }
    };

    const handleUserTyping = ({ conversationId }) => {
      if (activeConvRef.current?._id === conversationId) {
        setTypingConvId(conversationId);
      }
    };

    const handleUserStopTyping = ({ conversationId }) => {
      setTypingConvId((prev) =>
        prev === conversationId || activeConvRef.current?._id === conversationId ? null : prev
      );
    };

    const handleMessagesRead = ({ conversationId }) => {
      if (activeConvRef.current?._id === conversationId) {
        setMessages((prev) =>
          prev.map((m) => (m.senderId?._id === user._id || m.senderId === user._id ? { ...m, isRead: true } : m))
        );
      }
    };

    socket.on('online-users', handleOnlineUsers);
    socket.on('receive-message', handleReceiveMessage);
    socket.on('user-typing', handleUserTyping);
    socket.on('user-stop-typing', handleUserStopTyping);
    socket.on('messages-read', handleMessagesRead);

    const interval = setInterval(fetchConversations, 15000);
    return () => {
      clearInterval(interval);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      socket.off('online-users', handleOnlineUsers);
      socket.off('receive-message', handleReceiveMessage);
      socket.off('user-typing', handleUserTyping);
      socket.off('user-stop-typing', handleUserStopTyping);
      socket.off('messages-read', handleMessagesRead);
    };
  }, [user?._id]);

  useEffect(() => {
    if (activeConv) {
      setTypingConvId(null);
      if (activeConv.isDraft) {
        setMessages([]);
      } else {
        fetchMessages(activeConv._id);
      }
    }
  }, [activeConv?._id]);

  useEffect(() => {
    const withUserId = searchParams.get('with');
    if (!withUserId || loading || !user?._id) return;

    const existing = conversations.find((conv) =>
      conv.participants?.some((p) => String(p._id) === String(withUserId))
    );
    if (existing) {
      setActiveConv(existing);
      return;
    }

    const withName = searchParams.get('name') || 'User';
    const withRole = searchParams.get('role') || (user.role === 'employer' ? 'worker' : 'employer');
    setActiveConv({
      _id: `draft:${withUserId}`,
      isDraft: true,
      participants: [
        { _id: user._id, name: user.name, role: user.role },
        { _id: withUserId, name: withName, role: withRole },
      ],
    });
  }, [searchParams, conversations, loading, user?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const res = await chatAPI.getConversations();
      setConversations(res.data.data.conversations || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const res = await chatAPI.getMessages(conversationId);
      setMessages(res.data.data.messages || []);
      window.dispatchEvent(new Event('skillhire:sync-counts'));
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const handleTyping = (val) => {
    setNewMessage(val);
    if (!activeConv || !user?._id) return;
    const otherUser = getOtherUser(activeConv);
    if (!otherUser?._id) return;

    const socket = getSocket(user._id);
    if (!socket) return;
    socket.emit('typing', { receiverId: otherUser._id, senderId: user._id, conversationId: activeConv._id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop-typing', { receiverId: otherUser._id, senderId: user._id, conversationId: activeConv._id });
    }, 1500);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingFile(true);
    try {
      const res = await uploadAPI.uploadFile(file);
      const uploaded = res.data?.data?.file;
      if (uploaded) {
        setPendingAttachments((prev) => [...prev, uploaded]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'File upload failed');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSend = async () => {
    if ((!newMessage.trim() && pendingAttachments.length === 0) || !activeConv || sendingMessage) return;

    const otherUser = activeConv.participants.find((p) => p._id !== user._id);
    if (!otherUser) return;

    setSendingMessage(true);
    try {
      const res = await chatAPI.sendMessage({
        receiverId: otherUser._id,
        content: newMessage.trim(),
        attachments: pendingAttachments,
      });
      setMessages((prev) => [...prev, res.data.data.message]);
      setNewMessage('');
      setPendingAttachments([]);
      if (activeConv.isDraft) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('with');
        nextParams.delete('name');
        nextParams.delete('role');
        setSearchParams(nextParams, { replace: true });
      }
      if (user?._id) {
        getSocket(user._id)?.emit('stop-typing', {
          receiverId: otherUser._id,
          senderId: user._id,
          conversationId: activeConv._id,
        });
      }
      const convRes = await chatAPI.getConversations();
      const updatedConvs = convRes.data.data.conversations || [];
      setConversations(updatedConvs);
      const created = updatedConvs.find((c) =>
        c.participants?.some((p) => String(p._id) === String(otherUser._id))
      );
      if (created) setActiveConv(created);
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const getOtherUser = (conv) => {
    return conv.participants?.find((p) => p._id !== user._id) || {};
  };

  const formatTime = (date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return d.toLocaleDateString([], { weekday: 'short' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm) return true;
    const other = getOtherUser(conv);
    return other.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <h1 className="font-display text-2xl font-bold">Messages</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 h-[calc(100vh-12rem)] rounded-xl border border-border overflow-hidden">
        {/* Conversation List */}
        <div className={`lg:col-span-1 border-r border-border bg-card flex flex-col ${activeConv ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-3 border-b border-border">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
                <MessageSquare size={40} className="mb-3 opacity-30" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs mt-1">Messages from job interactions will appear here</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const other = getOtherUser(conv);
                const isActive = activeConv?._id === conv._id;

                return (
                  <button
                    key={conv._id}
                    onClick={() => setActiveConv(conv)}
                    className={`w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors border-b border-border/50 text-left
                      ${isActive ? 'bg-secondary font-medium' : ''}`}
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      {other.avatar && <AvatarImage src={other.avatar} alt={other.name} className="object-cover" />}
                      <AvatarFallback className="text-sm">{other.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm truncate">{other.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                        {conv.unreadCount > 0 && (
                          <span className="ml-2 h-5 w-5 rounded-full bg-primary text-[10px] font-bold flex items-center justify-center text-white shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <Badge variant="outline" className="text-[9px] py-0 px-1 mt-1 capitalize">{other.role}</Badge>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Message Thread */}
        <div className={`lg:col-span-2 flex flex-col bg-background ${!activeConv ? 'hidden lg:flex' : 'flex'}`}>
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center gap-3 p-4 border-b border-border bg-card/50">
                <button onClick={() => setActiveConv(null)} className="lg:hidden p-1 hover:bg-secondary/50 rounded">
                  <ArrowLeft size={20} />
                </button>
                <Avatar className="h-9 w-9">
                  {getOtherUser(activeConv).avatar && (
                    <AvatarImage src={getOtherUser(activeConv).avatar} alt={getOtherUser(activeConv).name} className="object-cover" />
                  )}
                  <AvatarFallback className="text-sm">
                    {getOtherUser(activeConv).name?.charAt(0)?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{getOtherUser(activeConv).name}</p>
                  <div className="flex items-center gap-1.5">
                    {onlineUserIds.has(String(getOtherUser(activeConv)._id)) ? (
                      <>
                        <Circle size={8} className="text-emerald-400 fill-emerald-400" />
                        <span className="text-xs text-emerald-400">Online</span>
                      </>
                    ) : (
                      <>
                        <Circle size={8} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Offline</span>
                      </>
                    )}
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs text-muted-foreground capitalize">{getOtherUser(activeConv).role}</span>
                    {typingConvId === activeConv._id && (
                      <span className="text-xs text-primary italic ml-1">typing...</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                  const isOwn = msg.senderId?._id === user._id || msg.senderId === user._id;
                  return (
                    <div key={msg._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                        isOwn
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-card border border-border rounded-bl-md'
                      }`}>
                        {msg.content && (
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                        )}
                        {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            {msg.attachments.map((att, idx) => (
                              att.isImage ? (
                                <a key={idx} href={att.url} target="_blank" rel="noopener noreferrer" className="block">
                                  <img
                                    src={att.url}
                                    alt={att.originalName || 'image'}
                                    className="max-h-48 rounded-md object-cover border border-black/10"
                                  />
                                </a>
                              ) : (
                                <a
                                  key={idx}
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`flex items-center gap-1.5 text-xs underline ${isOwn ? 'text-primary-foreground' : 'text-primary'}`}
                                >
                                  <FileText size={13} />
                                  <span className="truncate max-w-[180px]">{att.originalName || 'Attachment'}</span>
                                </a>
                              )
                            ))}
                          </div>
                        )}
                        <p className={`text-[10px] mt-1 flex items-center gap-1 ${isOwn ? 'text-primary-foreground/75 justify-end' : 'text-muted-foreground'}`}>
                          <span>{formatTime(msg.createdAt)}</span>
                          {isOwn && (msg.isRead ? <CheckCheck size={12} /> : <Check size={12} />)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-3 border-t border-border bg-card/50 space-y-2">
                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingAttachments.map((att, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border text-xs"
                      >
                        <FileText size={12} />
                        <span className="max-w-[140px] truncate">{att.originalName}</span>
                        <button
                          type="button"
                          onClick={() => setPendingAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.zip,.txt,.md,.json,.csv"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFile}
                    title="Attach file (max 10 MB)"
                  >
                    <Paperclip size={16} />
                  </Button>
                  <Input
                    placeholder={uploadingFile ? 'Uploading file...' : 'Type a message...'}
                    value={newMessage}
                    onChange={(e) => handleTyping(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    className="flex-1"
                    autoFocus
                  />
                  <Button
                    onClick={handleSend}
                    disabled={(!newMessage.trim() && pendingAttachments.length === 0) || sendingMessage || uploadingFile}
                    size="icon"
                  >
                    <Send size={18} />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <div className="p-6 rounded-full bg-primary/10 mb-4">
                <MessageSquare size={40} className="text-primary" />
              </div>
              <h3 className="text-lg font-medium text-foreground">Select a conversation</h3>
              <p className="text-sm mt-1">Choose a conversation to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
