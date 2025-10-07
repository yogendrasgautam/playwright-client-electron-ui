import React, { useState } from "react";
import styled from "styled-components";
import { QuerySidebarProps } from "../types";

const SidebarContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  color: white;
`;

const Header = styled.div`
  padding: 1rem;
  background-color: #34495e;
  border-bottom: 1px solid #2c3e50;
`;

const Title = styled.h2`
  margin: 0;
  font-size: 1.2rem;
  color: #ecf0f1;
`;

const StatusIndicator = styled.div`
  display: flex;
  align-items: center;
  margin-top: 0.5rem;
  font-size: 0.9rem;
  color: #95a5a6;
`;

const QueryForm = styled.form`
  padding: 1rem;
  border-bottom: 1px solid #34495e;
`;

const QueryInput = styled.textarea`
  width: 100%;
  min-height: 100px;
  padding: 0.75rem;
  border: 1px solid #34495e;
  border-radius: 4px;
  background-color: #34495e;
  color: white;
  font-size: 0.9rem;
  resize: vertical;
  font-family: inherit;

  &::placeholder {
    color: #bdc3c7;
  }

  &:focus {
    outline: none;
    border-color: #3498db;
  }
`;

const SubmitButton = styled.button<{ disabled: boolean }>`
  width: 100%;
  padding: 0.75rem;
  margin-top: 0.5rem;
  background-color: ${(props) => (props.disabled ? "#7f8c8d" : "#3498db")};
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 0.9rem;
  cursor: ${(props) => (props.disabled ? "not-allowed" : "pointer")};
  transition: background-color 0.2s;

  &:hover {
    background-color: ${(props) => (props.disabled ? "#7f8c8d" : "#2980b9")};
  }
`;

function QuerySidebar({
  onQuerySubmit,
  isProcessing,
}: QuerySidebarProps): JSX.Element {
  const [query, setQuery] = useState<string>("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (query.trim() && !isProcessing) {
      onQuerySubmit(query.trim());
      setQuery("");
    }
  };

  return (
    <SidebarContainer>
      <Header>
        <Title>Natural Language Queries</Title>
        <StatusIndicator>
          Client-Side Browser Automation
        </StatusIndicator>
      </Header>

      <QueryForm onSubmit={handleSubmit}>
        <QueryInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter your natural language query here...&#10;&#10;Examples:&#10;• Open google.com and search for 'playwright'&#10;• Navigate to dev.mbodev.me and login&#10;• Take a screenshot of the current page&#10;• Click on the login button"
          disabled={isProcessing}
        />
        <SubmitButton
          type="submit"
          disabled={!query.trim() || isProcessing}
        >
          {isProcessing ? "Processing..." : "Execute Query"}
        </SubmitButton>
      </QueryForm>
    </SidebarContainer>
  );
}

export default QuerySidebar;
