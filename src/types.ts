import React from 'react';

export interface RuleDetails {
    id: string;
    title: string;
    rationale: React.ReactNode;
    description: React.ReactNode;
    severity: string;
    result: string;
    idents: string;
}

export interface RuleData {
    severity: string;
    element: React.ReactNode;
}
