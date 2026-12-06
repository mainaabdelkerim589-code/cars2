# Database Plan

PostgreSQL is not yet connected. `DATABASE_URL` is an external production requirement.

Required production entities:

- manufacturers
- vehicle models
- vehicle generations
- model years
- trims
- regional specifications
- vehicles
- vehicle media
- 3D assets
- configurator options
- saved configurations
- inventory
- favorites
- customers
- sourcing requests
- request updates
- appointments
- comparisons
- featured vehicles
- WhatsApp settings
- site settings

Demonstration catalog records must remain separate from locally verified inventory. Migrations must preserve existing data and use indexes, timestamps, foreign keys, and constraints.
