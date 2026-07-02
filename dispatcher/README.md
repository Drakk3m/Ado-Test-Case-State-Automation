# Azure DevOps GitHub Dispatcher

This Node.js Azure Function receives a raw Azure DevOps `workitem.updated` webhook and forwards it to this repository as a GitHub `repository_dispatch` event. The complete ADO body is preserved under `client_payload.ado_event`; it is never logged.

The function uses the Azure Functions v4 programming model, exposes the `ado-dispatcher` HTTP function, accepts `POST` only, and requires an Azure Function key (`authLevel: function`).

## Application Settings

Configure these settings on the Azure Function App:

| Setting | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GITHUB_DISPATCH_TOKEN` | Yes | None | GitHub token allowed to create repository dispatch events. |
| `GITHUB_OWNER` | No | `Drakk3m` | Target GitHub repository owner. |
| `GITHUB_REPO` | No | `Ado-Test-Case-State-Automation` | Target GitHub repository name. |
| `GITHUB_EVENT_TYPE` | No | `ado-work-item-updated` | GitHub repository dispatch event type. |

Store `GITHUB_DISPATCH_TOKEN` only as a protected Function App setting. Never put it in source control, Service Hook payloads, URLs, logs, or local settings committed to Git.

## Local Development

1. Install Node.js 20 or newer and Azure Functions Core Tools v4.
2. Run `npm install` inside `dispatcher/`.
3. Copy `local.settings.example.json` to `local.settings.json` and replace its token placeholder locally.
4. Run `npm start`.

`local.settings.json` and `node_modules/` are ignored.

## Azure DevOps Service Hook

Configure the webhook in Azure DevOps:

1. Open **Project Settings**.
2. Select **Service hooks**.
3. Create a **Web Hooks** subscription.
4. Select **Work item updated**.
5. Set **Work Item Type** to **Test Case**.
6. Set the URL to the deployed Azure Function endpoint, including its function key.

The approval bot workflow expects a GitHub `repository_dispatch` event with type `ado-work-item-updated`. The dispatcher sends:

```json
{
  "event_type": "ado-work-item-updated",
  "client_payload": {
    "ado_event": {
      "eventType": "workitem.updated",
      "resource": {
        "workItemId": 12345,
        "rev": 7
      }
    }
  }
}
```

The implementation logs only safe metadata: ADO event type, Work Item ID, revision, target repository, target event type, and GitHub status on failures. It never logs the full ADO payload, GitHub token, authorization header, PATCH body, or comment body.

## Responses

- `202`: GitHub accepted the repository dispatch (`204` from GitHub).
- `400`: Request body is not valid JSON.
- `500`: `GITHUB_DISPATCH_TOKEN` is missing.
- `502`: GitHub could not be reached or returned a non-`204` response.
