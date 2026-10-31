import React, { useState, useRef, useEffect } from 'react';
import { EvidenceStrengthBadge } from './EvidenceStrengthBadge';

interface Message {
  role: 'agent' | 'user';
  content: string;
  evidenceItems?: EvidenceItem[];
  timestamp: Date;
}

interface EvidenceItem {
  type: 'screenshot' | 'snapshot' | 'data';
  url: string;
  imageUrl?: string;
  description: string;
  date: string;
}

interface CoachingInterfaceProps {
  productUrl: string;
  onComplete: (summary: any) => void;
}

export const CoachingInterface: React.FC<CoachingInterfaceProps> = ({
  productUrl,
  onComplete
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [evidenceCanvas, setEvidenceCanvas] = useState<EvidenceItem[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    // Initial message from agent
    setMessages([{
      role: 'agent',
      content: `I've analyzed ${productUrl}. I can see your headline is "Study the Bible with AI" and you're targeting Christian students. Before I dive deeper, what's your main concern?`,
      timestamp: new Date()
    }]);
  }, [productUrl]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const sendMessage = async () => {
    if (!input.trim()) return;
    
    // Add user message
    const userMsg: Message = {
      role: 'user',
      content: input,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);
    
    // Simulate agent processing (in real app, call API)
    setTimeout(() => {
      const agentResponse: Message = {
        role: 'agent',
        content: generateAgentResponse(input),
        evidenceItems: generateMockEvidence(),
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, agentResponse]);
      setEvidenceCanvas(prev => [...prev, ...agentResponse.evidenceItems!]);
      setIsThinking(false);
    }, 2000);
  };
  
  const generateAgentResponse = (userInput: string): string => {
    if (userInput.toLowerCase().includes('users') || userInput.toLowerCase().includes('traction')) {
      return `Let me check how the 3 active survivors got their first users... 

I found that all 3 survivors launched in niche communities first:
- BibleStudy.app: r/Christianity (Feb 2023, 100+ upvotes)
- ScriptureAI: Private beta via church network (Mar 2023)
- VerseMemory: Product Hunt (May 2023, #3 product of the day)

📊 Pattern: 3/3 started with targeted community launch, NOT broad marketing.

Would you like me to analyze the specific messaging they used in these launches?`;
    }
    
    return `I'm analyzing that aspect. Let me pull the evidence...`;
  };
  
  const generateMockEvidence = (): EvidenceItem[] => {
    return [
      {
        type: 'screenshot',
        url: 'https://reddit.com/r/Christianity/comments/...',
        imageUrl: '/mock-screenshots/reddit-post.png',
        description: 'BibleStudy.app Reddit launch post',
        date: '2023-02-15'
      },
      {
        type: 'snapshot',
        url: 'https://web.archive.org/web/20230301/biblestudy.app',
        imageUrl: '/mock-screenshots/biblestudy-early.png',
        description: 'Early homepage (March 2023)',
        date: '2023-03-01'
      }
    ];
  };
  
  return (
    <div className="coaching-interface h-screen flex">
      {/* Chat Panel */}
      <div className="chat-panel flex-1 flex flex-col bg-white dark:bg-gray-900">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold">🤖 Coaching Session</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Analyzing: {productUrl}
          </p>
        </div>
        
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`
                  max-w-[80%] rounded-lg p-4
                  ${msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                  }
                `}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
                
                {msg.evidenceItems && msg.evidenceItems.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-300 dark:border-gray-600">
                    <div className="text-xs font-semibold mb-2">Evidence added to canvas →</div>
                    {msg.evidenceItems.map((item, i) => (
                      <div key={i} className="text-xs flex items-center gap-2">
                        <span>📎</span>
                        <span className="truncate">{item.description}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="text-xs opacity-70 mt-2">
                  {msg.timestamp.toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
          
          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse">🤔</div>
                  <span className="text-gray-600 dark:text-gray-400">
                    Analyzing patterns in survivors...
                  </span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Input */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Type your response or ask a question..."
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
              disabled={isThinking}
            />
            <button
              onClick={sendMessage}
              disabled={isThinking || !input.trim()}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
          
          {/* Quick responses */}
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setInput('Show me the communities they used')}
              className="text-xs px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Show communities
            </button>
            <button
              onClick={() => setInput('Analyze my messaging')}
              className="text-xs px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Analyze messaging
            </button>
            <button
              onClick={() => setInput("That's enough, generate summary")}
              className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Finish session
            </button>
          </div>
        </div>
      </div>
      
      {/* Evidence Canvas */}
      <div className="evidence-canvas w-[400px] bg-gray-50 dark:bg-gray-950 border-l border-gray-200 dark:border-gray-700 overflow-y-auto">
        <div className="p-4">
          <h3 className="text-lg font-bold mb-4">📊 Evidence Canvas</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Evidence collected during this session
          </p>
          
          <div className="space-y-3">
            {evidenceCanvas.map((item, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-gray-900 rounded-lg p-3 border border-gray-200 dark:border-gray-700"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.description}
                    className="w-full h-32 object-cover rounded mb-2"
                  />
                )}
                
                <div className="text-sm font-semibold mb-1">{item.description}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                  {item.date}
                </div>
                
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                >
                  <span>🔗</span>
                  <span>View source</span>
                </a>
              </div>
            ))}
            
            {evidenceCanvas.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                Evidence will appear here as the agent finds it
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
