# v1.0 release checklist

## Before publishing

- Review the v1.0 pull request, including demo replacement confirmation, persistence detachment and mobile navigation.
- Ensure the main branch quality and browser checks pass.
- Verify the package and lockfile versions are 1.0.0.
- Review the public-mode smoke test, production advisory gate, screenshots and reproducible demo metrics.
- Review documented limits: schematic routes, frozen evidence, fictional assumptions, public mode without storage.

## Publish the reviewed commit

After merging, open **Actions → Publish ATLAS v1.0.0 → Run workflow**, select `main`, and enter `v1.0.0` as confirmation. The workflow performs fresh quality and browser tests, checks that its commit is still main, and refuses an existing tag or release. Only then does it create the GitHub release from that exact commit. No hosting service is provisioned by this workflow.

Verify the release page, tag, notes and source archive on GitHub. If validation fails, inspect the failing job and fix via a new PR rather than bypassing the gate.

## Optional portfolio polish

Repository description: Interactive geospatial intelligence and economic scenario simulator built with React, TypeScript and Three.js.

Suggested topics: `react`, `typescript`, `nextjs`, `threejs`, `geospatial`, `data-visualization`, `graph-algorithms`, `simulation`, `playwright`.

A project license and any public hosting provider remain owner decisions. Do not advertise a live URL until a deployment has been verified.
