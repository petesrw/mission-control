/**
 * ActivityLog Component
 * Displays chronological activity log for a task
 */

'use client';

import { useEffect, useState } from 'react';
import { Send, User } from 'lucide-react';
import type { TaskActivity } from '@/lib/types';

interface ActivityLogProps {
  taskId: string;
}

export function ActivityLog({ taskId }: ActivityLogProps) {
  const [activities, setActivities] = useState<TaskActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadActivities();
    const interval = setInterval(loadActivities, 5000);
    return () => clearInterval(interval);
  }, [taskId]);

  const loadActivities = async () => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/logs`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data);
      }
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      if (res.ok) {
        setMessage('');
        loadActivities(); // Reload to show new message
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'spawned':
        return '🚀';
      case 'updated':
        return '✏️';
      case 'completed':
        return '✅';
      case 'file_created':
        return '📄';
      case 'status_changed':
        return '🔄';
      case 'user_message':
        return '👤';
      case 'comment':
        return '💬';
      case 'thought':
        return '💭';
      case 'tool_use':
        return '🛠️';
      case 'tool_result':
        return '📋';
      default:
        return '📝';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    if (diff < 60000) return 'just now';
    if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      return `${mins} min${mins > 1 ? 's' : ''} ago`;
    }
    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-mc-text-secondary">Loading activities...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px]">
      <div className="flex-1 overflow-y-auto space-y-3 p-1">
        {activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-mc-text-secondary">
            <div className="text-4xl mb-2">📝</div>
            <p>No activity yet</p>
          </div>
        ) : (
          activities.map((activity) => (
            <div
              key={activity.id}
              className={`flex gap-3 p-3 rounded-lg border ${activity.activity_type === 'user_message'
                ? 'bg-mc-bg-tertiary border-mc-accent/30'
                : 'bg-mc-bg border-mc-border'
                }`}
            >
              {/* Icon */}
              <div className="text-2xl flex-shrink-0 select-none">
                {getActivityIcon(activity.activity_type)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-sm font-medium ${activity.activity_type === 'user_message' ? 'text-blue-400' :
                      activity.activity_type === 'tool_use' ? 'text-cyan-400' :
                        activity.activity_type === 'thought' ? 'text-purple-400' :
                          'text-mc-text'
                    }`}>
                    {activity.activity_type === 'user_message' ? 'You' :
                      activity.activity_type === 'tool_use' ? 'Tool Use' :
                        activity.activity_type === 'thought' ? 'Clarity (Thinking)' :
                          activity.agent?.name || 'Clarity'}
                  </span>
                  <span className="text-xs text-mc-text-secondary ml-auto">
                    {formatTimestamp(activity.created_at)}
                  </span>
                </div>

                <div className={`text-sm break-words whitespace-pre-wrap ${activity.activity_type === 'thought' ? 'text-mc-text-secondary italic' :
                    activity.activity_type === 'tool_use' ? 'font-mono text-xs bg-slate-900/50 p-2 rounded text-cyan-300' :
                      'text-mc-text'
                  }`}>
                  {activity.message.replace(/^User: /, '')}
                </div>

                {/* Metadata / Details */}
                {activity.metadata && (
                  <div className="mt-2 text-xs text-mc-text-secondary font-mono overflow-x-auto">
                    {(() => {
                      try {
                        const meta = JSON.parse(activity.metadata);
                        // If it's tool use, maybe show args nicely?
                        return <pre>{JSON.stringify(meta, null, 2)}</pre>;
                      } catch (e) {
                        return activity.metadata;
                      }
                    })()}
                  </div>
                )}
              </div>
            </div>
          ))
        )
        }
      </div>

      {/* Chat Input */}
      < div className="pt-4 mt-2 border-t border-mc-border" >
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Reply to agent..."
            className="flex-1 bg-mc-bg border border-mc-border rounded-lg px-4 py-2 text-sm text-mc-text focus:outline-none focus:border-mc-accent"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!message.trim() || sending}
            className="p-2 bg-mc-accent text-white rounded-lg hover:bg-mc-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div >
    </div >
  );
}
