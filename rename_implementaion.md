FOUH → FOH Rename Implementation Plan

Objective

Rename the mobile application from FOUH to FOH throughout the React Native + Expo mobile app.

The current app was mistakenly created with the name FOUH. The client's actual product name is FOH.

Critical scope rule

ONLY modify the mobile application's frontend, React Native/Expo configuration, branding, assets, and other mobile-app files required for the rename.

DO NOT modify, inspect for implementation purposes, migrate, refactor, or otherwise interfere with the backend.

Backend services, APIs, database schemas, Supabase/Firebase/server functions, server-side environment variables, backend business logic, authentication infrastructure, storage, database data, backend deployment configuration, and backend repositories must remain untouched.

1. Required Rename

Replace the incorrect product name:

FOUH

with:

FOH

Also identify case variations and branding usages such as:

FOUH

Fouh

fouh

FOUH

com.anonymous.fouh

other app/package identifiers containing fouh, where changing them is safe and appropriate for the Expo mobile app

Do NOT blindly replace every occurrence. Analyze each occurrence first and determine whether it belongs to the mobile frontend/configuration or backend/external integration.

2. First: Full Mobile Project Audit

Before making changes, analyze the entire mobile project.

Determine:

Project root.

Expo configuration.

React Native configuration.

Package manager and lockfile.

Source-code directories.

Navigation structure.

Screens.

Components.

Hooks.

Context/providers.

Constants/config files.

Assets.

Icons and splash-screen configuration.

Android configuration, if present.

iOS configuration, if present.

Environment/configuration files.

Build configuration.

EAS configuration.

App identifiers/bundle identifiers.

Deep-link configuration.

Notification configuration.

Any mobile-only third-party configuration.

Tests containing the old name.

Documentation/readme files belonging specifically to the mobile project.

Generated/build/cache directories that should NOT be edited manually.

Create an internal checklist of every relevant occurrence of FOUH, Fouh, and fouh.

3. Search Strategy

Search the mobile project carefully using case-sensitive and case-insensitive searches.

Look for:

FOUH

Fouh

fouh

FOUH

com.anonymous.fouh

fouh inside filenames

FOUH inside filenames

app display names

bundle identifiers

package identifiers

URI schemes

notification configuration

splash-screen configuration

icon configuration

metadata

screen titles

headers

buttons

empty states

onboarding text

login/signup text

profile text

settings text

checkout/order text

error messages

loading screens

navigation labels

accessibility labels

test snapshots

test strings

analytics labels that are clearly mobile-app branding

mobile-only environment/configuration values

Do not rely on one global find-and-replace.

Every occurrence must be classified before modification.

4. Classify Every Occurrence

For each match, classify it as one of:

A. Frontend branding

Safe to rename.

Examples:

FOUH
Fouh
fouh
FOUH Store
Welcome to FOUH
FOUH Account
FOUH Orders

Change these to the correct FOH branding where appropriate.

B. Expo/mobile configuration

Analyze and update when it belongs specifically to this mobile application.

Potential locations include:

app.json
app.config.js
app.config.ts
package.json
eas.json
metro.config.js
babel.config.js
tsconfig.json
android/
ios/

Only modify files that actually exist in the project.

C. Mobile application identifier

Look for identifiers such as:

com.anonymous.fouh

or other identifiers containing fouh.

Determine whether the identifier is:

Expo-generated,

Android application ID,

iOS bundle identifier,

URL scheme,

deep-link identifier,

build identifier.

If it is a mobile-owned identifier and changing it is safe, update it consistently to an appropriate FOH identifier.

For example, if the current identifier is:

com.anonymous.fouh

a suitable replacement could be:

com.anonymous.foh

Do not invent a different production identifier if the project already has an established client-owned identifier.

If changing an identifier can break an external service integration, document the dependency and avoid touching backend configuration.

D. Backend/external service reference

If an occurrence is part of:

backend API URL

backend environment configuration

database

Supabase project configuration

Firebase backend configuration

server function

backend repository

backend-only environment variable

database table

server-side authentication configuration

server-side storage

server deployment

backend business logic

DO NOT MODIFY IT.

The mobile frontend may continue referencing the existing backend endpoint/project.

The goal is a frontend/app rename, not a backend migration.

5. Screens and UI

Inspect every frontend screen.

Do not only change obvious screens.

Check:

Splash

Onboarding

Welcome

Login

Signup

OTP

Forgot password

Home

Search

Categories

Product/service listing

Product/service details

Cart

Checkout

Payment

Orders

Order details

Rental/order status

Notifications

Profile

Account

Settings

Help

About

Empty states

Error states

Modals

Bottom sheets

Headers

Footers

Navigation tabs

Drawer/menu

Authentication screens

Any additional custom screens

Replace visible FOUH branding with FOH.

Preserve the existing UI design, layout, spacing, colors, animations, typography, navigation behavior, and functionality.

Do not redesign the app.

6. Branding Assets

Inspect the mobile assets.

Look for:

logo files

splash images

app icons

adaptive icons

favicon if used by Expo web configuration

onboarding illustrations containing text

image assets containing the old brand name

SVG files

PNG/JPG/WebP assets

Lottie animations

locally stored branding assets

If an image itself visually contains FOUH, do not simply change the filename.

Determine whether the asset needs to be replaced/edited.

If the project already contains a correct FOH asset, use it.

If no replacement asset exists, do not fabricate a new brand design unless explicitly instructed.

Document any remaining visual asset that still contains FOUH and requires a new client-provided asset.

7. Expo Configuration

Inspect all Expo configuration.

Potential files:

app.json
app.config.js
app.config.ts
eas.json
package.json

Check fields such as:

{
  "expo": {
    "name": "...",
    "slug": "...",
    "scheme": "...",
    "ios": {
      "bundleIdentifier": "..."
    },
    "android": {
      "package": "..."
    }
  }
}

Update the application display name from FOUH to FOH.

For example:

"name": "FOH"

Analyze slug separately.

If the slug is:

fouh

change it to:

foh

only if doing so is appropriate for the Expo project.

Do not alter unrelated Expo settings.

8. Package.json

Inspect:

package.json

Check:

package name

scripts

project metadata

dependencies

configuration

description

repository metadata

If the package name is specifically the mobile app's package identity and contains fouh, update it where appropriate.

Do not change dependency names.

Do not rename third-party packages.

Do not modify scripts unless they explicitly reference the old mobile project name.

Preserve the package manager lockfile consistency.

9. Android

If an android/ directory exists, inspect it.

Check mobile-owned references to:

application ID

namespace

AndroidManifest

app label

resource strings

Gradle configuration

package declarations

deep links

intent filters

notification configuration

Update the application branding where appropriate.

Do not modify backend/server code.

Be careful with generated/native files.

If the project uses Expo prebuild/generated native directories, determine whether the source-of-truth is Expo configuration before manually changing generated files.

10. iOS

If an ios/ directory exists, inspect it.

Check:

Bundle Identifier

Display Name

URL schemes

Info.plist

project settings

native app metadata

notification configuration

native references to the old mobile name

Update only mobile-owned branding/configuration.

Do not modify backend services.

If native files are generated from Expo configuration, prefer updating the Expo source-of-truth and regenerate only if appropriate.

11. EAS Configuration

Inspect:

eas.json

and any EAS-related project configuration.

Check whether the old name appears in:

build profiles

submit profiles

project identifiers

environment variables

scripts

Do not blindly rename EAS project IDs.

A project identifier may be externally registered and changing it could disconnect builds.

Only change values that are clearly application branding or mobile-owned configuration.

12. Environment Files

Inspect mobile environment files such as:

.env
.env.local
.env.development
.env.production

and Expo public environment variables such as:

EXPO_PUBLIC_*

Do NOT modify backend URLs, backend project IDs, API endpoints, database configuration, or credentials simply because the old app name appears nearby.

Only change an environment variable if it is clearly a mobile display/configuration value.

Never expose secrets.

Never print secret values into the final report.

13. Navigation and Text

Search navigation definitions for old branding.

Examples:

title: "FOUH"
headerTitle: "FOUH"
tabBarLabel: "FOUH"
drawerLabel: "FOUH"

Update to FOH.

Also search for dynamically generated strings:

`Welcome to ${...}`

and constants such as:

APP_NAME = "FOUH"
BRAND_NAME = "FOUH"

Update the mobile-owned branding constants.

If there is already a centralized app-name constant, prefer using that instead of duplicating "FOH" throughout the codebase.

Do not perform unnecessary refactoring.

14. Accessibility

Search:

accessibilityLabel

accessibilityHint

accessibilityRole

testID

screen-reader strings

If FOUH is part of user-visible accessibility text, update it to FOH.

Do not change unrelated test IDs unless they specifically represent the old app branding and changing them is safe.

15. Tests

Inspect mobile tests.

Search:

FOUH
Fouh
fouh

Update test expectations that refer to visible branding.

Do not modify backend tests.

Do not weaken or remove tests merely to make them pass.

After changes, run the available frontend test suite.

16. File and Folder Names

Search filenames and folders for:

fouh
FOUH
Fouh

Rename them only if they are mobile/frontend-owned and the rename is necessary.

Do not rename:

dependency directories

generated files unnecessarily

lockfiles

backend directories

backend references

external service identifiers

files where the old string is part of a third-party API contract

Update imports/references if a frontend asset/file is renamed.

17. Generated and Cache Files

Do NOT manually edit:

node_modules/
.expo/
dist/
build/
coverage/
.git/

or other generated/cache directories.

If generated native files are present, identify their source-of-truth first.

18. Git Safety

Before making changes:

git status

Review the current working tree.

Do not overwrite unrelated user changes.

After implementation:

git status
git diff

Review every changed file.

Do not commit automatically unless explicitly requested.

19. Implementation Process

Follow this exact workflow:

Phase 1 — Audit

Identify project root.

Identify Expo/React Native architecture.

Identify package manager.

Identify frontend source directories.

Search for all variants of FOUH.

Search filenames.

Inspect Expo configuration.

Inspect Android/iOS configuration if present.

Inspect EAS configuration.

Identify backend boundaries.

Create a mental/file-based rename map.

Phase 2 — Safe Rename

Update app display name.

Update visible frontend branding.

Update screen titles.

Update navigation labels.

Update mobile-owned constants.

Update mobile-owned package/app identifiers when appropriate.

Update mobile assets if replacement assets already exist.

Update mobile tests.

Update relevant mobile filenames/imports.

Phase 3 — Validation

Run the project's existing validation commands.

Examples, depending on the actual project:

npx expo-doctor
npx tsc --noEmit
npm test

or the project's existing equivalents.

Do not install unrelated packages just for validation.

Do not change the project's package manager.

If the project uses uv, do not assume it applies to this React Native project; use the project's actual JavaScript package manager.

Phase 4 — Final Search

Run a final search for:

FOUH
Fouh
fouh

Classify every remaining result.

Expected remaining occurrences should be only:

intentionally preserved external/backend references

historical documentation if intentionally retained

generated files

dependency files

third-party references

values that must remain unchanged for external compatibility

There should be no accidental visible FOUH branding remaining in the mobile frontend.

20. Important Backend Boundary

This is extremely important.

The mobile app may communicate with a backend whose project/service identifiers contain fouh.

That does NOT mean the backend should be renamed.

For example, if mobile code contains:

https://api.example.com

or a Supabase/Firebase project reference, preserve it unless it is clearly a frontend branding value.

The app's UI can say:

FOH

while continuing to communicate with the existing backend.

Do not:

rename backend projects

rename Supabase projects

rename databases

rename tables

rename backend functions

modify backend APIs

modify server environment variables

migrate backend data

modify authentication providers

modify storage buckets

modify server deployment

change API contracts

change backend business logic

21. Do Not Redesign

The task is a rename implementation, not a UI redesign.

Preserve:

existing visual design

colors

typography

spacing

layouts

animations

transitions

navigation

components

business logic

API behavior

authentication flow

checkout flow

order flow

state management

existing functionality

Only change what is necessary for the FOH rename.

22. Avoid Blind Global Replacement

Do NOT run something equivalent to:

sed -i 's/FOUH/FOH/g'

across the entire project.

This could accidentally modify:

backend references

API contracts

external IDs

secrets/configuration

dependency metadata

generated files

database references

unrelated strings

Instead, inspect and modify files deliberately.

23. Final Acceptance Criteria

The implementation is complete only when:

Branding

App displays FOH everywhere appropriate.

Splash screen uses FOH branding where applicable.

Onboarding uses FOH.

Login/signup uses FOH where applicable.

Home uses FOH where applicable.

Profile/settings/about use FOH where applicable.

Navigation uses FOH where applicable.

Empty/error states do not accidentally display FOUH.

Accessibility strings do not accidentally display FOUH.

Configuration

Expo app name is correct.

Expo slug is evaluated and updated if appropriate.

Android application label is correct if applicable.

iOS display name is correct if applicable.

Mobile-owned identifiers are evaluated.

EAS configuration is evaluated.

Package metadata is evaluated.

Assets

Existing FOH assets are used where appropriate.

No visible FOUH branding remains in mobile-owned assets where replacement is available.

Asset imports remain valid.

Code Quality

No accidental backend changes.

No unrelated refactoring.

No broken imports.

No broken navigation.

No broken configuration.

TypeScript/lint/test validation passes where configured.

Final search has no accidental FOUH frontend occurrences.

Safety

Existing user changes were preserved.

No secrets were exposed.

No backend files were modified.

No automatic git commit was created.

24. Final Report

After implementation, provide a concise report containing:

Changed

List the important frontend/config files changed.

Example:

app.json
package.json
src/screens/HomeScreen.tsx
src/screens/ProfileScreen.tsx
...

Branding Changes

Summarize where FOUH → FOH was changed.

Identifier Changes

Clearly state whether any Android/iOS/Expo identifiers were changed.

Assets

State whether existing assets were updated/replaced or whether any old-branded assets still require a new FOH asset.

Preserved

Explicitly state:

Backend/API/database/server configuration was not modified.

Remaining FOUH References

List any intentionally preserved occurrences and explain why each was not changed.

Validation

Report the commands actually run and their results.

Do not claim a command passed if it was not run.

Final Instruction to the Coding Agent

You are implementing a FOUH → FOH mobile application rename.

Think of this as a controlled branding/configuration migration.

Analyze first. Modify second. Validate third.

Make the smallest safe set of changes required to make the mobile application consistently branded as FOH, while preserving the current application functionality and completely avoiding backend modifications.

Do not redesign the application.

Do not refactor unrelated code.

Do not modify backend services.

Do not blindly replace strings globally.

Inspect every occurrence and make a deliberate decision about whether it belongs to the mobile frontend, mobile configuration, or backend/external infrastructure.