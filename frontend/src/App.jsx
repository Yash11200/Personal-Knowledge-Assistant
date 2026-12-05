import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import DocumentsPanel from './components/DocumentsPanel';
import Header from './components/Header';
import { getHealth } from './services/api';

function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [health, setHealth] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [refreshDocs, setRefreshDocs] = useState(0);

  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await getHealth();
        setHealth(data);
      } catch {
        setHealth({ status: 'error', services: {} });
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <Header health={health} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          conversationId={conversationId}
          setConversationId={setConversationId}
        />
        <main className="flex-1 overflow-hidden">
          {activeTab === 'chat' && (
            <ChatPanel
              conversationId={conversationId}
              setConversationId={setConversationId}
            />
          )}
          {activeTab === 'documents' && (
            <DocumentsPanel
              onUpload={() => setRefreshDocs(n => n + 1)}
              refreshKey={refreshDocs}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
