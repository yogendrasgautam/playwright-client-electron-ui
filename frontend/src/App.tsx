import React from "react";
import styled from "styled-components";
import QuerySidebar from "./components/QuerySidebar";
import BrowserView from "./components/BrowserView";
import { useAgentLoop } from "./hooks/useAgentLoop";
import "./App.css";

const AppContainer = styled.div`
  display: flex;
  height: 100vh;
  background-color: #f5f5f5;
`;

const SidebarContainer = styled.div`
  width: 400px;
  background-color: #2c3e50;
  border-right: 1px solid #34495e;
  display: flex;
  flex-direction: column;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #ecf0f1;
`;

const Header = styled.div`
  background-color: #34495e;
  color: white;
  padding: 1rem;
  text-align: center;
  font-size: 1.5rem;
  font-weight: bold;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

const BrowserContainer = styled.div`
  flex: 1;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  min-height: 0; /* Critical for flex scrolling */
`;

function App(): JSX.Element {
  const { sessions, isProcessing, executeQuery, toggleSession } = useAgentLoop();

  const handleQuerySubmit = (query: string): void => {
    executeQuery(query);
  };

  return (
    <AppContainer>
      <SidebarContainer>
        <QuerySidebar
          onQuerySubmit={handleQuerySubmit}
          isProcessing={isProcessing}
        />
      </SidebarContainer>

      <MainContent>
        <Header>Playwright MCP Browser Automation (Client-Side)</Header>
        <BrowserContainer>
          <BrowserView
            sessions={sessions}
            isProcessing={isProcessing}
            onToggleSession={toggleSession}
          />
        </BrowserContainer>
      </MainContent>
    </AppContainer>
  );
}

export default App;
