-- Seed data: 3 sites, 10 employees, the budgets, and the week of 21 December 2026 from the design.
INSERT INTO sites (id, name, address) VALUES
  ('site-soho', 'Coral Soho', '21 Greek Street, London W1D 4DZ'),
  ('site-shoreditch', 'Coral Shoreditch', '8 Rivington Street, London EC2A 3DU'),
  ('site-greenwich', 'Coral Greenwich', '55 Mill Lane, London SE10 9GB');
--> statement-breakpoint
INSERT INTO employees (id, name, role, hourly_rate_cents, avatar_url) VALUES
  ('emp-katherine', 'Katherine Doe', 'Waitress', 5000, '/avatars/katherine-doe.png'),
  ('emp-john', 'John Smith', 'Waiter', 5000, '/avatars/john-smith.png'),
  ('emp-tom', 'Tom Clarke', 'Chef', 6500, null),
  ('emp-marco', 'Marco Rossi', 'Chef', 6000, '/avatars/marco-rossi.png'),
  ('emp-carol', 'Carol Saragosa', 'Bartender', 5000, null),
  ('emp-cathy', 'Cathy Leung', 'Waiter', 5000, null),
  ('emp-priya', 'Priya Patel', 'Waitress', 4500, null),
  ('emp-aisha', 'Aisha Bello', 'Bartender', 4800, null),
  ('emp-liam', 'Liam O''Brien', 'Waiter', 4200, null),
  ('emp-sofia', 'Sofia Garcia', 'Waitress', 4500, null);
--> statement-breakpoint
-- $16,500 a week and $820 a month.
INSERT INTO budgets (period, amount_cents) VALUES ('week', 1650000), ('month', 82000);
--> statement-breakpoint
INSERT INTO shifts (id, site_id, starts_at, ends_at, break_start, break_end, is_open, notes, version, updated_at) VALUES
  ('shift-0001', 'site-soho', 1797843600000, 1797858000000, null, null, 0, '', 1, 1797674400000),
  ('shift-0002', 'site-soho', 1797926400000, 1797939000000, null, null, 0, '', 1, 1797674400000),
  ('shift-0003', 'site-shoreditch', 1797940800000, 1797962400000, null, null, 0, '', 1, 1797674400000),
  ('shift-0004', 'site-greenwich', 1798009200000, 1798025400000, null, null, 1, '', 1, 1797674400000),
  ('shift-0005', 'site-soho', 1798027200000, 1798048800000, null, null, 0, '', 1, 1797674400000),
  ('shift-0006', 'site-shoreditch', 1798138800000, 1798183800000, null, null, 0, '', 1, 1797674400000),
  ('shift-0007', 'site-greenwich', 1798115400000, 1798135200000, null, null, 1, '', 1, 1797674400000),
  ('shift-0008', 'site-soho', 1798322400000, 1798363800000, null, null, 0, 'Contact Kat and assign substitute just in case', 1, 1797674400000);
--> statement-breakpoint
INSERT INTO shift_assignees (shift_id, employee_id, status, rate_cents) VALUES
  ('shift-0001', 'emp-katherine', 'confirmed', 5000),
  ('shift-0001', 'emp-john', 'confirmed', 5000),
  ('shift-0001', 'emp-tom', 'confirmed', 6500),
  ('shift-0001', 'emp-marco', 'confirmed', 6000),
  ('shift-0001', 'emp-priya', 'confirmed', 4500),
  ('shift-0001', 'emp-aisha', 'confirmed', 4800),
  ('shift-0001', 'emp-liam', 'confirmed', 4200),
  ('shift-0001', 'emp-sofia', 'confirmed', 4500),
  ('shift-0002', 'emp-katherine', 'confirmed', 5000),
  ('shift-0002', 'emp-john', 'confirmed', 5000),
  ('shift-0002', 'emp-tom', 'confirmed', 6500),
  ('shift-0002', 'emp-marco', 'confirmed', 6000),
  ('shift-0002', 'emp-priya', 'confirmed', 4500),
  ('shift-0002', 'emp-aisha', 'confirmed', 4800),
  ('shift-0002', 'emp-liam', 'confirmed', 4200),
  ('shift-0002', 'emp-sofia', 'confirmed', 4500),
  ('shift-0003', 'emp-katherine', 'confirmed', 5000),
  ('shift-0003', 'emp-john', 'confirmed', 5000),
  ('shift-0003', 'emp-tom', 'confirmed', 6500),
  ('shift-0003', 'emp-marco', 'confirmed', 6000),
  ('shift-0003', 'emp-priya', 'confirmed', 4500),
  ('shift-0003', 'emp-aisha', 'confirmed', 4800),
  ('shift-0003', 'emp-liam', 'confirmed', 4200),
  ('shift-0003', 'emp-sofia', 'confirmed', 4500),
  ('shift-0005', 'emp-cathy', 'confirmed', 5000),
  ('shift-0005', 'emp-carol', 'confirmed', 5000),
  ('shift-0005', 'emp-priya', 'pending', 4500),
  ('shift-0005', 'emp-liam', 'pending', 4200),
  ('shift-0005', 'emp-sofia', 'pending', 4500),
  ('shift-0005', 'emp-aisha', 'pending', 4800),
  ('shift-0006', 'emp-katherine', 'confirmed', 5000),
  ('shift-0006', 'emp-john', 'confirmed', 5000),
  ('shift-0006', 'emp-tom', 'confirmed', 6500),
  ('shift-0006', 'emp-marco', 'confirmed', 6000),
  ('shift-0006', 'emp-priya', 'confirmed', 4500),
  ('shift-0006', 'emp-aisha', 'confirmed', 4800),
  ('shift-0006', 'emp-liam', 'confirmed', 4200),
  ('shift-0006', 'emp-sofia', 'confirmed', 4500),
  ('shift-0008', 'emp-katherine', 'confirmed', 5000),
  ('shift-0008', 'emp-carol', 'pending', 5000),
  ('shift-0008', 'emp-john', 'confirmed', 5000);
