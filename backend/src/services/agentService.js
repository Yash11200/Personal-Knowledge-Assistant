/**
 * Lightweight Agent that can decide to use tools:
 * - search_knowledge_base
 * - list_documents
 * - get_document_summary
 */
const Document = require('../models/Document');
const { chat, generate } = require('./ollamaService');
const { retrieveRelevantChunks } = require('./ragService');

const AGENT_SYSTEM = `You are a Personal Knowledge Assistant Agent. You have access to tools to help answer user questions about their documents.

Available tools:
1. search_knowledge_base(query: string) - Search the knowledge base for relevant information
2. list_documents() - List all documents in the knowledge base
3. get_document_info(documentId: string) - Get basic info about a specific document

When you need information, respond with a tool call in this exact JSON format:
{"tool": "tool_name", "args": {"param": "value"}}

When you have enough information to answer, respond with the final answer (plain text or markdown). Do NOT wrap final answers in JSON.

Be helpful, accurate, and cite sources when possible.`;

async function listDocuments() {
  const docs = await Document.find({ status: 'ready' })
    .select('title sourceType size createdAt tags status')
    .sort({ createdAt: -1 })
    .lean();

  return docs.map(d => ({
    id: d._id.toString(),
    title: d.title,
    type: d.sourceType,
    size: d.size,
    tags: d.tags,
    createdAt: d.createdAt
  }));
}

async function getDocumentInfo(documentId) {
  const doc = await Document.findById(documentId)
    .select('title sourceType size status chunks.length tags createdAt errorMessage')
    .lean();

  if (!doc) return { error: 'Document not found' };

  return {
    id: doc._id.toString(),
    title: doc.title,
    type: doc.sourceType,
    size: doc.size,
    status: doc.status,
    chunkCount: doc.chunks?.length || 0,
    tags: doc.tags,
    createdAt: doc.createdAt,
    error: doc.errorMessage
  };
}

async function executeTool(toolName, args) {
  switch (toolName) {
    case 'search_knowledge_base':
      const chunks = await retrieveRelevantChunks(args.query || '', 5);
      return {
        results: chunks.map(c => ({
          title: c.title,
          text: c.text,
          score: c.score
        }))
      };

    case 'list_documents':
      return { documents: await listDocuments() };

    case 'get_document_info':
      return await getDocumentInfo(args.documentId);

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

function parseToolCall(text) {
  try {
    // Look for JSON object in the response
    const match = text.match(/\{[\s\S]*"tool"[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
  } catch (e) {
    // not a tool call
  }
  return null;
}

async function runAgent(query, maxSteps = 3) {
  const messages = [
    { role: 'user', content: query }
  ];

  const toolResults = [];
  let finalAnswer = null;

  for (let step = 0; step < maxSteps; step++) {
    const response = await chat(messages, {
      system: AGENT_SYSTEM,
      temperature: 0.2
    });

    const toolCall = parseToolCall(response);

    if (toolCall && toolCall.tool) {
      console.log(`🤖 Agent step ${step + 1}: calling ${toolCall.tool}`);
      const result = await executeTool(toolCall.tool, toolCall.args || {});
      toolResults.push({ tool: toolCall.tool, args: toolCall.args, result });

      messages.push({ role: 'assistant', content: response });
      messages.push({
        role: 'user',
        content: `Tool result for ${toolCall.tool}:\n${JSON.stringify(result, null, 2)}\n\nContinue or provide the final answer.`
      });
    } else {
      finalAnswer = response;
      break;
    }
  }

  if (!finalAnswer) {
    // Force a final answer
    messages.push({
      role: 'user',
      content: 'Please provide your final answer based on the information gathered so far.'
    });
    finalAnswer = await chat(messages, {
      system: AGENT_SYSTEM,
      temperature: 0.2
    });
  }

  return {
    answer: finalAnswer,
    toolCalls: toolResults,
    steps: toolResults.length
  };
}

module.exports = {
  runAgent,
  listDocuments,
  executeTool
};
