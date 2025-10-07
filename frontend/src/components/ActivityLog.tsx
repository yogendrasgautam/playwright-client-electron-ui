import React from "react";
import styled from "styled-components";
import { QuerySession, Message } from "../types";

interface ActivityLogProps {
  sessions: QuerySession[];
  onToggleSession: (sessionId: string) => void;
}

const LogContainer = styled.div`
  flex: 1;
  padding: 1rem;
  overflow-y: auto;
  overflow-x: hidden;
  background-color: white;
  min-height: 0;
`;

const LogTitle = styled.h3`
  margin: 0 0 1rem 0;
  color: #495057;
  font-size: 1.1rem;
`;

const SessionAccordion = styled.div`
  margin-bottom: 0.75rem;
  border: 1px solid #dee2e6;
  border-radius: 6px;
  overflow: hidden;
  background-color: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
`;

const SessionHeader = styled.div<{ isExpanded: boolean; isCompleted: boolean }>`
  padding: 0.875rem 1rem;
  background-color: ${(props) =>
    props.isCompleted ? "#e8f4f8" : "#f8f9fa"};
  border-bottom: ${(props) =>
    props.isExpanded ? "1px solid #dee2e6" : "none"};
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: background-color 0.2s;

  &:hover {
    background-color: ${(props) =>
      props.isCompleted ? "#d4eaf2" : "#e9ecef"};
  }
`;

const SessionHeaderLeft = styled.div`
  flex: 1;
  min-width: 0;
`;

const SessionTitle = styled.div`
  font-weight: 600;
  color: #2c3e50;
  font-size: 0.95rem;
  margin-bottom: 0.25rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SessionTimestamp = styled.div`
  font-size: 0.8rem;
  color: #6c757d;
`;

const SessionHeaderRight = styled.div`
  margin-left: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const StatusBadge = styled.span<{ isCompleted: boolean }>`
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 500;
  background-color: ${(props) =>
    props.isCompleted ? "#d4edda" : "#fff3cd"};
  color: ${(props) => (props.isCompleted ? "#155724" : "#856404")};
`;

const ExpandIcon = styled.span<{ isExpanded: boolean }>`
  font-size: 1.2rem;
  color: #6c757d;
  transition: transform 0.2s;
  transform: ${(props) => (props.isExpanded ? "rotate(90deg)" : "rotate(0)")};
  user-select: none;
`;

const SessionContent = styled.div<{ isExpanded: boolean }>`
  max-height: ${(props) => (props.isExpanded ? "2000px" : "0")};
  overflow: ${(props) => (props.isExpanded ? "auto" : "hidden")};
  transition: max-height 0.3s ease-in-out;
  background-color: #fafbfc;
`;

const MessagesContainer = styled.div`
  padding: 0.75rem;
`;

const LogItem = styled.div`
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  border-radius: 4px;
  font-size: 0.9rem;
  line-height: 1.4;
`;

const LogStatus = styled(LogItem)`
  background-color: #fff3cd;
  border: 1px solid #ffeaa7;
  color: #856404;
`;

const LogResult = styled(LogItem)`
  background-color: #d4edda;
  border: 1px solid #c3e6cb;
  color: #155724;
`;

const LogError = styled(LogItem)`
  background-color: #f8d7da;
  border: 1px solid #f5c6cb;
  color: #721c24;
`;

const LogUser = styled(LogItem)`
  background-color: #d1ecf1;
  border: 1px solid #bee5eb;
  color: #0c5460;
`;

const LogTool = styled(LogItem)`
  background-color: #e7f3ff;
  border: 1px solid #b8daff;
  color: #004085;
`;

const LogHeader = styled.div`
  font-weight: bold;
  margin-bottom: 0.25rem;
`;

const LogContent = styled.div`
  white-space: pre-wrap;
  word-break: break-word;
`;

const LogTimestamp = styled.div`
  font-size: 0.8rem;
  opacity: 0.7;
  margin-top: 0.25rem;
`;

const EmptyState = styled.div`
  text-align: center;
  color: #6c757d;
  padding: 2rem;
  font-style: italic;
`;

function ActivityLog({ sessions, onToggleSession }: ActivityLogProps): JSX.Element {
  const formatTimestamp = (timestamp: Date): string => {
    return timestamp.toLocaleTimeString();
  };

  const formatFullTimestamp = (timestamp: Date): string => {
    return timestamp.toLocaleString();
  };

  const renderLogItem = (message: Message): JSX.Element => {
    let LogComponent;
    let headerText;

    switch (message.type) {
      case "error":
        LogComponent = LogError;
        headerText = "Error";
        break;
      case "result":
        LogComponent = LogResult;
        headerText = "Result";
        break;
      case "user":
        LogComponent = LogUser;
        headerText = "User Query";
        break;
      case "tool":
        LogComponent = LogTool;
        headerText = "Tool Execution";
        break;
      case "status":
      default:
        LogComponent = LogStatus;
        headerText = "Status Update";
        break;
    }

    return (
      <LogComponent key={message.id}>
        <LogHeader>{headerText}</LogHeader>
        <LogContent>
          {message.result || message.message || message.query}
        </LogContent>
        <LogTimestamp>{formatTimestamp(message.timestamp)}</LogTimestamp>
      </LogComponent>
    );
  };

  return (
    <LogContainer>
      <LogTitle>Activity Log</LogTitle>
      {sessions.length === 0 ? (
        <EmptyState>No queries executed yet</EmptyState>
      ) : (
        sessions.map((session) => (
          <SessionAccordion key={session.id}>
            <SessionHeader
              isExpanded={session.isExpanded}
              isCompleted={session.isCompleted}
              onClick={() => onToggleSession(session.id)}
            >
              <SessionHeaderLeft>
                <SessionTitle>{session.title}</SessionTitle>
                <SessionTimestamp>
                  {formatFullTimestamp(session.timestamp)}
                </SessionTimestamp>
              </SessionHeaderLeft>
              <SessionHeaderRight>
                <StatusBadge isCompleted={session.isCompleted}>
                  {session.isCompleted ? "Completed" : "Processing"}
                </StatusBadge>
                <ExpandIcon isExpanded={session.isExpanded}>▶</ExpandIcon>
              </SessionHeaderRight>
            </SessionHeader>
            <SessionContent isExpanded={session.isExpanded}>
              <MessagesContainer>
                {session.messages.map(renderLogItem)}
              </MessagesContainer>
            </SessionContent>
          </SessionAccordion>
        ))
      )}
    </LogContainer>
  );
}

export default ActivityLog;
