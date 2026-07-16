package com.dentalwings.approvalbot.config;

import java.util.Set;

public record ProjectApprovalConfig(String projectName, boolean enabled, Set<String> supportedWorkItemTypes,
                                    String approvedBySmeField, String approvedBySqaField, String testVersionField,
                                    Set<String> reversibleBusinessFields, Set<String> smeUsers, Set<String> sqaUsers,
                                    String botIdentityEmail, WorkflowStateNames stateNames)
{
    public ProjectApprovalConfig
    {
        stateNames = stateNames == null ? WorkflowStateNames.defaults() : stateNames;
        testVersionField = testVersionField == null || testVersionField.isBlank() ? null : testVersionField.trim();
    }

    public ProjectApprovalConfig(String projectName, boolean enabled, Set<String> supportedWorkItemTypes,
            String approvedBySmeField, String approvedBySqaField, Set<String> reversibleBusinessFields,
            Set<String> smeUsers, Set<String> sqaUsers, String botIdentityEmail, WorkflowStateNames stateNames)
    {
        this(projectName, enabled, supportedWorkItemTypes, approvedBySmeField, approvedBySqaField, null,
                reversibleBusinessFields, smeUsers, sqaUsers, botIdentityEmail, stateNames);
    }

    public ProjectApprovalConfig(String projectName, boolean enabled, Set<String> supportedWorkItemTypes,
            String approvedBySmeField, String approvedBySqaField, Set<String> reversibleBusinessFields,
            Set<String> smeUsers, Set<String> sqaUsers, String botIdentityEmail)
    {
        this(projectName, enabled, supportedWorkItemTypes, approvedBySmeField, approvedBySqaField, null,
                reversibleBusinessFields, smeUsers, sqaUsers, botIdentityEmail, WorkflowStateNames.defaults());
    }
}
