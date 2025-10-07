import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { QuerySession } from "../types";
import ActivityLog from "./ActivityLog";

interface BrowserViewProps {
  sessions: QuerySession[];
  isProcessing: boolean;
  onToggleSession: (sessionId: string) => void;
}

const BrowserContainer = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  overflow: hidden;
`;

const BrowserHeader = styled.div`
  background-color: #f8f9fa;
  border-bottom: 1px solid #dee2e6;
  padding: 0.75rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const BrowserControls = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const ControlButton = styled.button`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  cursor: pointer;

  &:nth-child(1) {
    background-color: #ff5f57;
  }

  &:nth-child(2) {
    background-color: #ffbd2e;
  }

  &:nth-child(3) {
    background-color: #28ca42;
  }
`;

const AddressBar = styled.div`
  flex: 1;
  margin: 0 1rem;
  padding: 0.5rem 1rem;
  background-color: white;
  border: 1px solid #dee2e6;
  border-radius: 20px;
  font-size: 0.9rem;
  color: #6c757d;
  text-align: center;
`;

const BrowserContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
  overflow: hidden;
`;

const WelcomeScreen = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
  color: #6c757d;
`;

const WelcomeIcon = styled.div`
  width: 80px;
  height: 80px;
  background-color: #e9ecef;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
  font-size: 2rem;
`;

const WelcomeTitle = styled.h2`
  margin: 0 0 1rem 0;
  color: #495057;
  font-size: 1.5rem;
`;

const WelcomeText = styled.p`
  margin: 0 0 1rem 0;
  max-width: 400px;
  line-height: 1.6;
`;

const ExampleQueries = styled.div`
  margin-top: 2rem;
  text-align: left;
`;

const ExampleTitle = styled.h3`
  margin: 0 0 1rem 0;
  color: #495057;
  font-size: 1.1rem;
`;

const ExampleList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

const ExampleItem = styled.li`
  padding: 0.5rem 0;
  border-bottom: 1px solid #e9ecef;
  color: #6c757d;
  font-size: 0.9rem;

  &:last-child {
    border-bottom: none;
  }

  &::before {
    content: "•";
    color: #007bff;
    font-weight: bold;
    margin-right: 0.5rem;
  }
`;


const ProcessingOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
`;

const ProcessingMessage = styled.div`
  background-color: white;
  padding: 1rem 2rem;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
  color: #495057;
`;

const Spinner = styled.div`
  width: 20px;
  height: 20px;
  border: 2px solid #e9ecef;
  border-top: 2px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
`;

function BrowserView({
  sessions,
  isProcessing,
  onToggleSession,
}: BrowserViewProps): JSX.Element {
  const [showWelcome, setShowWelcome] = useState<boolean>(true);

  useEffect(() => {
    // Show welcome screen if no sessions
    setShowWelcome(sessions.length === 0);
  }, [sessions]);

  return (
    <BrowserContainer>
      <BrowserHeader>
        <BrowserControls>
          <ControlButton />
          <ControlButton />
          <ControlButton />
        </BrowserControls>
        <AddressBar>
          {sessions.length > 0
            ? "Playwright MCP Browser"
            : "Ready for automation"}
        </AddressBar>
        <div style={{ width: "60px" }} />
      </BrowserHeader>

      <BrowserContent style={{ position: "relative" }}>
        {isProcessing && (
          <ProcessingOverlay>
            <ProcessingMessage>
              <Spinner />
              Executing your query...
            </ProcessingMessage>
          </ProcessingOverlay>
        )}

        {showWelcome ? (
          <WelcomeScreen>
            <WelcomeIcon>🌐</WelcomeIcon>
            <WelcomeTitle>Playwright MCP Browser</WelcomeTitle>
            <WelcomeText>
              Enter a natural language query in the sidebar to start automating
              browser actions. The Playwright MCP server will execute your
              commands and display the results here.
            </WelcomeText>

            <ExampleQueries>
              <ExampleTitle>Example Queries:</ExampleTitle>
              <ExampleList>
                <ExampleItem>
                  Open google.com and search for 'playwright'
                </ExampleItem>
                <ExampleItem>Navigate to dev.mbodev.me and login</ExampleItem>
                <ExampleItem>Take a screenshot of the current page</ExampleItem>
                <ExampleItem>Click on the login button</ExampleItem>
                <ExampleItem>Fill out a form with test data</ExampleItem>
                <ExampleItem>Extract text from a specific element</ExampleItem>
              </ExampleList>
            </ExampleQueries>
          </WelcomeScreen>
        ) : (
          <ActivityLog sessions={sessions} onToggleSession={onToggleSession} />
        )}
      </BrowserContent>
    </BrowserContainer>
  );
}

export default BrowserView;
