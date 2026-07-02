const { app } = require('@azure/functions');

const DEFAULT_OWNER = 'Drakk3m';
const DEFAULT_REPO = 'Ado-Test-Case-State-Automation';
const DEFAULT_EVENT_TYPE = 'ado-work-item-updated';
const GITHUB_API_VERSION = '2022-11-28';

app.http('ado-dispatcher', {
  methods: ['POST'],
  authLevel: 'function',
  handler: async (request, context) => {
    let adoPayload;
    try {
      adoPayload = await request.json();
    } catch (_error) {
      return jsonResponse(400, {
        status: 'error',
        reason: 'invalid_json'
      });
    }

    if (!adoPayload || typeof adoPayload !== 'object' || Array.isArray(adoPayload)) {
      return jsonResponse(400, {
        status: 'error',
        reason: 'invalid_json'
      });
    }

    const owner = setting('GITHUB_OWNER', DEFAULT_OWNER);
    const repo = setting('GITHUB_REPO', DEFAULT_REPO);
    const targetEventType = setting('GITHUB_EVENT_TYPE', DEFAULT_EVENT_TYPE);
    const token = setting('GITHUB_DISPATCH_TOKEN', '');
    const metadata = extractMetadata(adoPayload);

    context.log('ADO webhook dispatch received', {
      eventType: metadata.eventType,
      workItemId: metadata.workItemId,
      revision: metadata.revision,
      repository: `${owner}/${repo}`,
      targetEventType
    });

    if (!token) {
      context.error('GitHub dispatch is not configured', {
        repository: `${owner}/${repo}`,
        targetEventType
      });
      return jsonResponse(500, {
        status: 'error',
        reason: 'dispatcher_not_configured'
      });
    }

    const dispatchPayload = {
      event_type: targetEventType,
      client_payload: {
        ado_event: adoPayload
      }
    };

    let githubResponse;
    try {
      githubResponse = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/dispatches`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-GitHub-Api-Version': GITHUB_API_VERSION,
            'User-Agent': 'ado-github-dispatcher'
          },
          body: JSON.stringify(dispatchPayload),
          signal: AbortSignal.timeout(15000)
        }
      );
    } catch (_error) {
      context.error('GitHub repository dispatch network failure', {
        repository: `${owner}/${repo}`,
        targetEventType
      });
      return jsonResponse(502, {
        status: 'error',
        reason: 'github_network_failure'
      });
    }

    if (githubResponse.status !== 204) {
      context.error('GitHub repository dispatch rejected', {
        repository: `${owner}/${repo}`,
        targetEventType,
        githubStatus: githubResponse.status
      });
      return jsonResponse(502, {
        status: 'error',
        reason: 'github_dispatch_failed',
        githubStatus: githubResponse.status
      });
    }

    context.log('GitHub repository dispatch accepted', {
      eventType: metadata.eventType,
      workItemId: metadata.workItemId,
      revision: metadata.revision,
      repository: `${owner}/${repo}`,
      targetEventType
    });

    return jsonResponse(202, {
      status: 'accepted',
      eventType: targetEventType,
      repository: `${owner}/${repo}`,
      workItemId: metadata.workItemId,
      revision: metadata.revision
    });
  }
});

function extractMetadata(adoPayload) {
  const resource = objectValue(adoPayload.resource);
  const revision = objectValue(resource.revision);

  return {
    eventType: scalarValue(adoPayload.eventType),
    workItemId: scalarValue(resource.workItemId ?? revision.id),
    revision: scalarValue(resource.rev ?? revision.rev)
  };
}

function objectValue(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function scalarValue(value) {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    return value.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200);
  }
  return 'unknown';
}

function setting(name, defaultValue) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() ? value.trim() : defaultValue;
}

function jsonResponse(status, jsonBody) {
  return {
    status,
    jsonBody
  };
}
