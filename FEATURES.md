# EasyPOS features, taken only from the design images

Source: `/home/tanim/Pictures/easypos` (94 pictures). This list has only what is visible in them. Brand names and the logo in the pictures are replaced by "EasyPOS"; colours and fonts follow `docs/design-system.md`, not the pictures.

## 0. Pictures used

| Folder | Pictures | Used for |
|---|---|---|
| `item/` | 12 | Items module (11 screens; `Pasted image.png` repeats Item Transfer) |
| `dashboard/` | 15 | Dashboard, Menu Dashboard, the four stat cards' links, Recent Transactions tabs, Sales & Purchase ranges, Top Categories |
| `Client/` | 4 | Client module |
| `Purchase/` | 6 | Purchase module |
| `Sales/` | 10 | Sales module |
| `Screenshots/` | 47 | 34 are copies of a picture above (matched by image comparison, not opened one by one). 12 are **not EasyPOS design**: a disk-recovery terminal, hosting plans, a chat with a hosting company, a dark accounting form and balance sheet, a document table, a folder dialog. They are ignored. |

## 1. Shell (on every screen)

### Top bar
- Round orange button to collapse and open the sidebar.
- Search box, placeholder "Search items...".
- Buttons: **Add** (orange), **POS** (navy), an icon button (navy), **Reports** (blue).
- Drop-downs: **Help**, the store/branch name, paper size (**A5**), language (**En**, with a translate icon).
- Bell, mail with a red count badge (0), and a sign-out icon.

### Sidebar
- Logo and name, then groups with small headings. A group opens to show its sub-menus; the open one is highlighted.
- **Dashboard**: Dashboard, Menu Dashboard.
- **Inventory**:
  - **Item**: Add Item, View Items, Barcode Generator, Transfer Item · IMEI Check & Change, Item Barcode Change, Offer & Discount · Category, Department, Company, Unit.
  - **Client**: Add Client, Clients List, Add Road Setup, Membership Card Registration · Client Payment, Payment List · Client Receive, Received List · Shop Visit Information, Shop Visit List, Shop Visit Report.
  - **Purchase**: Add Purchase Order, Purchase Order List · Add Purchase, Purchase List · Add Purchase Return, Purchase Returned List.
  - **Sales**: Sales Dashboard, POS - Quick Sales · Add Sales Order, Sales Order List · Add Sales, Sales List · Sales Delivery, Delivered List · Add Sales Return, Returned List.
- **Others**: Utility, Discount Card, Target Settings, Installment, Warranty, Monthly Bill, Vehicle Management, Mobile Banking. Each opens into its own entries (for example Utility: Transfer, Quotation, Chalan, Damage, Stock Audit).
- **Employee**: HR Dashboard, Employee, Salary, SR Commission, Attendance, Honorarium. **Bank**: Bank, Check, Assets. **Accounts**: Income, Expense, Item Wise Income and Expense, Billing, Cash. **Security & Setup**: Branch, User Management, Tools, SMS, Software Updates. **Reports**: All Reports Overview.
- The sidebar lists every entry of the live product, taken from its menu. An entry with no design picture yet opens the "not built" page (`shell/menu-data.ts`, status `none`).
- Groups are separated by lines; the list scrolls.

### Page frame
- Page title with a one-line description under it; a breadcrumb on some pages ("Dashboard / Sales List").
- Many pages have two buttons at the top right: **গাইড পড়ুন** (orange, a book icon) and **Start Tutorial** (violet).
- A footer with a copyright line on the left and a credit on the right.

## 2. Dashboard
- **Getting started card** (Bangla): title, a "don't show again" link, a one-line description, a progress bar "3/4", four steps with a done/pending pill (add first item, add a customer, first sale, see the sales report).
- **Greeting banner**: "Hi Demo", a "submit a ticket" link and an emergency phone number.
- **Four coloured stat cards**: Total Sales, Total Sales Return, Total Purchase, Total Purchase Return. Each opens its list: Total Sales → Sales List, Sales Return → Sales Return List, Total Purchase → Purchase List, Purchase Return → Purchase Returned List.
- **Sales & Purchase**: range buttons 1D, 1W, 1M, 3M, 1Y; two totals (Total Purchase, Total Sales); a line/bar chart with legend Sales (green) and Purchase (blue); x-axis hours for 1D and dates for longer ranges.
- **Overall Information**: "See My Collection" button; tiles Suppliers, Customer, Delivery; **Customers Overview** with a "Today" drop-down, a donut, and Sales and Return counts with percent badges.
- **Top Selling Products**: a Report link; rows with name, price, number of sales and an amount pill.
- **Low Stock Products**: a Report link; rows with name, code and stock (red when negative or zero).
- **Recent Sales**: a "Latest" drop-down; rows with name, quantity, price and a "Completed" pill.
- **Sales Statistics**: a year drop-down; Revenue and Expense chips with percent badges; a monthly bar chart (Jan to Dec) with positive and negative values.
- **Recent Transactions**: tabs **Sales** (Date, Customer and invoice link, Status "Billed", Total), **Purchase** (Date, Supplier and invoice link, Total), **Expenses** (Date, Type and expense link, Total).
- **Top Customers**: "This month" drop-down, a Report link; rows with name, place, number of invoices, amount.
- **Top Due Customers**: "This month" drop-down, a Report link; rows with name, place, amount.
- **Top Categories**: a period drop-down (Today / Weekly); a donut with a legend of category and sales count; **Category Statistics**: Total Number Of Categories, Total Number Of Products.

## 3. Menu Dashboard
- Title "Menu Dashboard" and a "Search menu..." box.
- Greeting banner as above.
- **Pinned Favorites**: tiles with an icon, a name, its group, and a pin button (18 tiles shown: Client Receive, Membership Card, Road Setup, Clients List, Client Entry, Bank Receive, Bank Payment List, Bank Payment, Bank List, Bank Entry, Income Items Setup, View Expense, Add Expense, View Income, Add Income, Payment Salary, Add Wages, New Ticket, All Reports Overview, Barcode Generator, Add Item).
- **All Menus**: one card per group with the count of entries and a pin button on each entry:
  - Accounts (13): Add Income, View Income, Add Expense, View Expense, Income Items Setup, Add Item Wise Income, View Item Wise Income, Add Item Wise Expense, View Item Wise Expense, Add Other Bill, View Other Bills, Add Transfer, View Transfer.
  - Bank (9): Bank Entry, Bank List, Bank Payment, Bank Payment List, Bank Receive, Bank Received List, Pending Check Entry, Pending Check Payment, Pending Check Receive.
  - Client (4): Client Entry, Clients List, Road Setup, Membership Card Registration. Client Payment (2): Client Payment, Payment List. Client Receive (2): Client Receive, Received List.
  - Dashboard (2). Employee (7): HR Dashboard, Add Employee, Employee List, Salary Configuration, Payment Salary, Payment List, Employee Attendance. Honorarium (4): Add Items, View Items, Add Honorarium, View Honorarium.
  - Inventory (11): Add Item, View Items, Barcode Generator, Transfer Item, IMEI Check & Change, Item Barcode Change, Offer & Discount, Category, Department, Company, Unit.
  - Others (8): Transfer Entry, Transfer List, Quotation Entry, Quotation List, Chalan Entry, Chalan List, Damage Entry, Damage List.
  - Purchases (6): Purchase Order Entry, Purchase Order List, Purchase Entry, Purchase List, Purchase Return Entry, Purchase Returned List. Reports (1): All Reports Overview.
  - Sales (9): POS - Quick Sales, Sales Order Entry, Sales Order List, Sales Entry, Sales List, Sales Delivery, Delivered List, Sales Return Entry, Returned List.
  - Security (12): Create Branch, Branch Access, Branch Information, Create User, Change Password, Purchase SMS, New Ticket, View Ticket, Reminder Entry, Reminder List, Installment Entry, Installment List.

## 4. Items (Inventory > Item): 11 screens

### 4.1 View Items ("Product List", "Manage your products")
- Top right: **Generate Barcode** (outline), **Add Product** (orange).
- **Search** card: a text box ("Name / Code / Category / Company"), **Search**, **Show All**, **Reset**.
- **Show only** chips with a check box each: Active, Expire Date, Warranty, Non Count Stock, IMEI, Yard, Color.
- Table card: "Show [10] entries" and a "Search:" box. Columns: #, Item Name, Item Code (red text), Purchase Price, Sales Price, Category, Department, Entry, Actions (edit, print). Round page buttons at the bottom (‹ 1 2 3 4 5 ›).

### 4.2 Add Item ("Add New Item", "Fill out details to register a product")
- Top: **Import Items** button (orange); **গাইড পড়ুন**; **Start Tutorial**.
- Check box "If you have Barcode?".
- **Item Code/Barcode \*** (filled in and read-only, "I1218185" style).
- **Item Name \***, **Description**.
- **Category \***, **Company \***, **Department \***, **Unit \***: each a drop-down with a lock icon beside its label and a **+** button to add a new one.
- **Purchase Price \***, **Sales Price \*** (with a percent control on the left), **Whole Sales Price \*** (all number boxes, start at 0).
- Button "▾ More options (Low / Up Stock, Vat, Discount, Image)" that opens more fields (the fields are not in the pictures).
- Check boxes: Active (ticked), Expire Date?, Box or Pack?, Warrenty Product?, Non Count Stock?, IMEI?, Yard?, Vehicle?, Color Product?.
- Buttons: **Submit Item**, **Save & Print Barcode**, **View Item**.

### 4.3 Barcode Generator
- Left card **Barcode Generator** ("Scan or search an item"):
  - **Scan Barcode** ("prints one label at once"): box, a chip button, an orange camera button. **Search Item** ("type part of the name or code"): box and search button.
  - **Item details** (read only): Item Code, Item Name, Price, Department.
  - **Label text for this item**: **Color** and **Size** drop-downs (print on their own line), **Footer text** (bottom line), **Copies**, **+ Add**.
- Right card **Preview & Settings** (default 38mm × 25mm):
  - **Preview** (2× actual size, press Generate to refresh).
  - **Label design** (saved for the branch): **Lines to print** chips Department, Branch, Name, Price, Footer; **Font size (px)** for Dept, Branch, Name, Price, Code, Footer; **Branch name on label**; **Save (Font + Options)**.
  - **Roll label size**: Width (mm), Height (mm), Qty.
  - **Sheet print settings** ("44 labels per sheet · 51.5 × 27.0 mm each"): Paper size (A4 — 210 × 297 mm), Labels per sheet (44 per sheet (4 × 11) — Default), Page margin (mm) Top, Bottom, Left/Right, Blank rows, check box "Leave a gap after each item".
- Bottom bar: **Generate**, "Roll printer:", "Paper sheet:" **Print A4 (multi items)**, and on the right **Bulk Select & Print**.

### 4.4 Transfer Item ("Item Transfer", "Individual Item Transfer")
- **Invoice Information** (collapsible): Invoice Number \* (read only), Date \* (read only, with calendar icon), Remarks.
- **Transfer Information** (collapsible), two panels:
  - **Item Transfer From (Out Qty)**: Search By Item Name; Item Code \*, Item Name \* (read only); Transfer Qty \*, Transfer Price \*; Price With Transport (disabled), Total Amount \*; Transfer Branch ID, Transfer Branch Name (read only); Stock (disabled).
  - **Item Transfer To (In Qty)**: Search By Item Name; Item Code \*, Item Name \*; Receive Qty \*, Receive Price \*; Price With Transport (disabled), Total Amount; Receive Branch ID, Receive Branch Name; Stock.
- Buttons: **Submit Transfer**, **Print**, **View Transfer**.

### 4.5 IMEI Check & Change ("IMEI Check & Change in Software")
- Card: **Search Serial IMEI Here** (drop-down), **Current IMEI** (read only), **New IMEI**, **Change**.
- Card: **Search Here** box with search button; table: Is Used, Serial No., iCode, Purchase Invoice (orange link), Purchase Return, Sales Invoice (green link), Sales Return, Damage Invoice.

### 4.6 Item Barcode Change ("Change Item Barcode")
- **Scan Barcode** and **Search Item** as in 4.3.
- **Item Name**, **Current Item Code** (read only), **New Item Code** (with a camera button); **Purchase Price** (orange figure), **Sales Price** (green figure); **Change Barcode**.
- Table: Item Code, Item Name, First ICode, Previous ICode, New ICode, Entry By, Branch Name.

### 4.7 Offer & Discount ("Offer & Discount Settings")
- Header with icon, guide and tutorial buttons, a one-line description, and an "Active offer engine" badge.
- **Offer Details**: Discount Ref. No \* (automatic, locked), From Date, To Date (YYYY-MM-DD); **Offer Type \*** as two cards: **Item Wise** ("Apply a discount to a specific product.", selected with a tick) and **Value Wise** ("Apply a discount when the order value is in a range.").
- **Item Wise Discount** ("Scan or search the item, then set its discount."): Scan Barcode, Search Item; **SELECTED ITEM** box with Item Code, Item Name, Company, Category, Retail Price, Wholesale Price, Discount (%), Discount Amount.
- Footer bar: "Ready" status and **Submit Discount**.
- The Value Wise form is not in the pictures.

### 4.8 to 4.11 Category, Company, Department, Unit (four screens with the same layout)
- Title and description: "Category Setup / Manage categories here", "Company Setup / Manage all company here", "Department Setup / Manage all department here.", "Unit Setup / Manage all unit here".
- Left card: **\<Name\> \*** box; a Bangla and English hint about renaming (pick the entry in the list first; renaming changes the name on every item that uses it); buttons **Add** (Category) or **Submit** (the others), **Delete**, **New**.
- Right card (orange left edge) "Recently added …" with a one-column list headed Category Name / Company Name / Department Name / Unit Name.

## 5. Client

- **Clients List** ("Manage your Client"): **Add New Client**; Search (Multiple) ("Name / Mobile / Address / ID"), Search, Show All, Reset; Thana, District, Route drop-downs (All …); table: #, Client Name, Address, Mobile, Client ID (red), Opening, Credit Limit, Entry, Action (edit, print, document); paging.
- **Client Entry** ("Add Client in Software"): Client ID \* (read only), Client Name \*, Client Type \*, Customer Category (Customer / Both only), Mobile \*, Address, Opening Balance, Credit Limit, District, P.S/Thana, Marketer Name, Client Road, Special Note; "▾ More details (Bank, Contact Person, Birth Date...)"; Active; **Submit Client**, **View Client**.
- **Road Setup**: Road \* box with the rename hint, **Submit**, **Delete**, **New**; "Recently added roads" list.
- **Membership Card Registration** ("New Membership Card", "Issue a discount membership card linked to a customer."): **New Entry**; **Card Information** (Edit Card Number switch, Card Number \* automatic, Date \*); **Customer** (Search Customer, Customer ID, Customer Name, Address, Mobile); **Benefits** (Discount \* in percent, allowed range 1 to 100, Remarks, Set Expiry Date switch); **Live Preview** card (member card with VIP tag, discount, customer name, card number, issue date) and a details list (Customer ID, Mobile, Address, Remarks, Expires); bottom bar: "Ready", **View**, **New**, **Submit**.
- Sidebar entries with no picture: Client Payment, Payment List, Client Receive, Received List, Shop Visit Information, Shop Visit List, Shop Visit Report.

## 6. Purchase

- **Add Purchase Order** ("Purchase Order Entry"): Invoice Details; Search Supplier (+ Add New), Balance; Scan Barcode, Search Item (+ Add New), Stock; Qty, Purchase Price; **Add**, **Cut**; List of Items (SL, Item ID, Item Name, Unit, Qty, Purchase Price, Total Amount) with a search box; Number of Item, Qty of Item, Total Amount; Remarks; Send SMS; **Submit Order**, **Save & Show**, **New**, **View**.
- **Purchase Order List**: **Add Order**; "Search (Multiple)" (Ino / Name / Mobile), "OR", From Date, To Date, **Filter by Date**; table: #, Name, Date, Ref., Address, Mobile, Total, Status, Entry, Actions.
- **Add Purchase** ("Purchase Entry"): Invoice Number \*, Date \*, Search Order Invoice; Search Supplier (+ Add New), Balance, **Quick Ledger**, **View Details**; Scan Barcode, Search Item (+ Add New), Stock; Qty, Purchase Price, Amount, Billing Price, Billing Amount, R.S Price, W.S Price, Discount (Items Settings), Code; **Add**, **Cut**; List of Items (SL, Item ID, Item Name, Unit, Qty, Purchase Price, Amount, Billing Price, Billing Amount); Order Qty, Number of Item, Total Qty; Remarks; Send SMS; Total Billing Amount, Total, Transport, Other's, Special Discount (%) (two boxes), Net Total, Cash Amount with "Auto", Due; **Submit**, **Save & Show**, **New**, **View**.
- **Purchase List**: **Add Purchase**; Search (Multiple), From Date, To Date, **Search**; table: #, Name, Date, Ref., Order Quantity, Purchase Quantity, Total, Total Billing Amount, Entry, Actions.
- **Add Purchase Return** ("Purchase Return"): as Add Purchase with Qty and **Damage Qty**; List (SL, Item ID, Item Name, Unit, Qty, Damage Qty, Purchase Price, Total Amount); Total, Transport, Other's, Special Discount (%), Net Total, Cash Amount, Due; **Submit Return**, **Print**, **New**, **View**.
- **Purchase Returned List** ("Returned Purchase List"): **Return Purchase**; Search (Multiple), From Date, To Date, **Search**; table: #, Supplier Name, Invoice No, Date, Supplier ID, Total Quantity, Total Amount, Entry, Actions.

## 7. Sales

- **Sales Dashboard**: breadcrumb; greeting banner; **Quick Actions** (New Sale, POS Sales, Sales Order, Sales Return, Delivery, Sales List); **Statistics Overview**: Today's Sales (count, amount), Today's Returns (count, amount), Net Sales Today (sales minus returns), User Information (name, branch, collapsible); **Recent Sales (Today)** with the empty state "No sales found for today" and **Create New Sale**.
- **POS - Quick Sales** ("Point of Sales"): breadcrumb; **Show Additional**, guide, tutorial. Left: Search Customer (+ Add New), Balance, **Ledger**, Credit Limit; Scan Barcode, Search Item; **Add Item**, **Cut Item**, **Return**; List of Items (SL, Item Code, Item Name, Unit, Qty, Sales Price, Discount, After Dis., Amount). Right: Total Item, Total Qty; Total \*, Discount \*; Discount (%), Discount; Net Total \*; **Available** points box and "Use Points" switch; Pay Mode (Cash); Cash Amount \* with "Auto"; Net Receive, Change, Due; Select Employee, Employee ID; Send SMS; **Save & Print**, **Save & Show**, **New**, **View**, **Hold**. Below: **Hold Invoice List** (Invoice No, Client Name, Net Total, Date, Entry By).
- **Add Sales** ("Sales Entry"): Invoice Details; Search Customer (+ Add New), Balance, **Quick Ledger**, **Custom**, Credit Limit; **Retail Price / Wholesale Price** toggle, Search IMEI, **Return**; Scan Barcode, Search Item, Stock; Qty, Price, Disc., Amount, Item Note; **Add**, **Cut**; List of Items (SL, Item ID, Item Name, Unit, Qty, Price, Discount, After Dis., Amount); Order Qty, Sales Item, Total Qty; Select Employee, Employee ID, Remarks, Send SMS, "Complete Order (Billed)"; **Show Additional**, Total, Discount, Special Discount (%), Net Total, Available points and "Use Points", Cash Amount \* with "Auto", Due; **Save & Print**, **Submit**, **Save & Show**, **New**, **View**, **Hold**; Hold Invoice List.
- **Add Sales Order** ("Sales Order Entry"): Invoice Details; Search Customer (+ Add New), Balance; Scan Barcode, Search Item, Stock; Qty, Sales Price, Amount; **Add**, **Cut**; List of Items (SL, Item ID, Item Name, Unit, Qty, Sales Price, Total Amount); Number of Item, Qty of Item, Total Amount; Remarks; Send SMS; **Submit Order**, **Save & Show**, **New**, **View**.
- **Sales Order List**: **Add Order**; Search (Multiple), From Date, To Date, **Search**; table: #, Name, Date, Ref., Address, Mobile, Total, Status, Entry, Actions.
- **Sales List**: **Add Sales**; Search (Multiple), From Date, To Date, **Search**; table: #, Name, Date, Ref., Sales Quantity, Total, Net, Receive, Due, Status, Entry, Actions.
- **Sales Delivery** ("Pending Sales Deliveries"): **New Sales**; Search (Multiple) ("Invoice / Name / Code / Mobile / Address"), From Date, To Date, **Search**, **Show All**, **Reset**; badges "Showing 100" and "Total Pending … Use Search / Date Filter / Show All To See The Rest"; table: #, Name, Date, Sales Quantity, Total, Due, Address, Mobile, Entry, Actions (six icon buttons per row).
- **Delivered List** ("Completed Deliveries"): **Back to pending for delivery list**; show entries and search; table: #, Name, Date, Ref., Sales Quantity, Total, Address, Mobile, Status (Delivered), Entry, Actions (print).
- **Add Sales Return**: Invoice Number \*, Date \*, Search Sales Invoice (drop-down and an eye button); Search Customer (+ Add New), Balance; Scan Barcode, Search Item, Stock; Qty, Damage Qty, Sales Price, Amount; **Add**, **Cut**; List (SL, Item ID, Item Name, Unit, Qty, Damage Qty, Sales Price, Total Amount); Number of Item, Total Qty, Remarks; Total, Transport, Other's, Discount (%), Net Total, Cash Amount, Due; **Submit Return**, **Print**, **New**, **View**.
- **Returned List** ("Sales Returns Overview"): **Return Sales**; Search (Multiple), From Date, To Date, **Search**; table: #, Supplier Name, Invoice No, Date, Supplier ID, Total Quantity, Total Amount, Entry, Actions.

## 8. Employee (pictures in `Employee/`)

Built on the web with the shared record screens; the data is kept in the browser until the API exists (`features/employee/employee-data.ts`).

- **Add Employee** ("Employee Entry"): Employee ID (made by the screen), name \*, date, type, district, thana, father's and mother's names, date of birth \*, marital status, blood group, gender, religion, addresses, mobile, National ID, email, picture, designation, working hours \*, present salary \*, conveyance, Iftari bill, Eid bonus, increment range, previous company / address / designation / salary, join and end dates, opening balance; **Active** and **Auto Salary** switches; Submit, Print, New, View.
- **Employee List**: **Add Employee**; table: #, Name, Date, EID, Designation, Mobile, Status, Entry, edit and print.
- **Salary Configuration** ("Employee Salary Settings"): date, month, setting type (Salary Setting or Bonus), employee type, employee, basic salary, over time and its amount, total salary, absent and its amount, grand total salary, "Apply to All Employees of This Type"; on the right the list of settings already made.
- **Payment Salary** ("Salary Disbursement"): invoice number, date, search employee with balance, name, mobile, address, amount \*, pay mode, note, Send SMS. **Payment List** ("Salary Payment List"): search, from and to dates; table with Name, Invoice, Date, Employee ID, Mobile, Amount, Pay Mode, Entry.
- **Employee Attendance**: date, **Load Employees**, All Present / All Absent / All Leave, search, a P / A / L choice for each person, totals, **Save Attendance**, **New / Clear**; the "Attendance Reports" button is not in the design.
- **HR Dashboard**: banner; overview cards (total employees, present today, absent today, on leave, salary paid this month); **Employee Attendance Insight** (search an employee, from and to dates, **Load report**, and this device's location); Quick Actions (Add Employee, View Employee List, Take Attendance, Pay Salary, Salary Settings); Reports & Settings (Attendance, Employee, Salary Settings and Salary Payment reports: not in the design yet).
- **Honorarium**: **Add Items** ("Add Wages Item": code, name \*, price \*, Active) and its list; **Add Honorarium** (search employee, item, qty, price, Add / Cut, list of items, number of items, qty, total amount, remarks, Send SMS) and **Honorarium List**.
- **SR Commission List**: period, employee (SR), net total, commission %, commission amount, entry date. Its entry screen has no picture.

## 9. Bank (pictures in `Bank/`)

Same record screens and local data (`features/bank/bank-data.ts`).

- **Add Bank** ("Bank Info Entry"): type (Bank/Card, Owner, Borrower & Lender), group, account name, account no (no change), address, known person, designation, mobile, opening balance, Is Default, Active. **Bank List**: Account Name, Account No, Address, Type, Opening Balance, Is Default, Status; edit and a star that makes a bank the default.
- **Bank Payment** and **Bank Receive**: search a bank (its current balance is shown), pay mode, amount, remarks; **Bank Payment List** and **Bank Received List**: search, dates; Bank Account, Bank Name, Address, Amount, Invoice No, Entry.
- **Bank Charge**: date, bank account, charge type, amount, note; **Bank Charge List**.
- **Pending Check** ("Pending Check Entry"): four stat cards (today, this month, pending total, next voucher), a date and search filter, the table (Voucher, Date, Name, Mobile, Check No, Issue Date, Type Receive or Send, Amount, edit, delete) and **New Voucher**.
- **Pending Check Payment / Receive** (entry and list): stat cards, voucher and date, search client (CID, name, address, mobile), check no, balance, cash or bank type (with the bank account), amount, note.
- **Assets**: **Asset Entry** (name \*, category, qty, brand / model, serial no, purchase date, location, responsible, pay mode, cost \*, depreciation % a year, salvage value, remarks, photo, invoice document; the code AST-0001 and the invoice number are made by the screen) and **Asset List** (Asset Code, Name, Category, Location, Responsible, Purchase Date, Cost, Book Value, Status, Invoice No; Active assets, cost and book value above the table). The book value is the cost less the yearly percent counted by day, never below the salvage value. **Asset Maintenance** (asset, vendor, work \*, pay mode, amount \*, remarks) and its list; **Asset Sale / Dispose** (asset, type Sold / Scrapped / Written Off, buyer, receive mode, sale amount, gain or loss against the book value; the asset's status changes) and its list; **Asset Report** (eight reports, an "Enable Date Filter" switch and a category filter).

## 10. Others (pictures in `Others/`)

Same record screens and local data (`features/others/others-data.ts`).

- **Utility**: **Transfer Entry / List** (from and to branch, lines with transfer price, transport, other's, discount, cash, due), **Quotation Entry / List**, **Challan Entry / List**, **Damage Entry / List** (Qty and Damage Qty, damage type). Stock Audit has no picture.
- **Discount Card**: **Add Membership Card** opens the Client > Membership Card screen, and **Membership Card List** (Client Name, Mobile, Invoice No, Date, Client ID, Discount %, Expiry with an "Expired" tag, Entry By; paged and searched by the server); **Coupon** (name, code, percent or fixed, discount, usage limit, dates, description, Active, live preview) and **Coupon Code List**; **Gift Card** and **Gift Card List**.
- **Target Settings**: four stat cards, Table / Grid, filters (type, period, status), the targets with progress and status (Achieved, In Progress, Missed), **New Target**.
- **Installment**: **Add Installment** (ID, sales invoice, down payment, remaining, type, date, amount, count, reminder, complete, ended by / date) and **Installment List** with a status filter.
- **Warranty**: **Dashboard** (counts by status, overdue, expiring soon, in progress, quick actions, latest activity), **Received**, **Sent to Supplier**, **Returned from Supplier**, **Delivered to Customer** (a case moves along these four), **Warranty List** (status filter) and **Warranty Reports** (eight reports).
- **Monthly Bill**: **Add Bill Item** and its list, **Add Billing** (customer, items, discount, tax, recurring) and **Billing List**, **Monthly Bill Setting**.
- **Vehicle Management**: **Dashboard**, **Vehicle Setup** (with driver assign), **Driver Setup**, **Daily Collection Entry / History** (mark as deposited), **Service & Expense Entry / List**, **Vehicle Downtime Entry / List**, **Vehicle Reports**, **Cylinder Test Setup / Entry / List / Reports** (expansion, result and next test date are worked out).
- **Mobile Banking**: **Dashboard** (hand cash, profit, receivable, payable, each service's balance), **Add Transaction** (ten types, four mobile services and three recharge services, the balances before and after), **Transaction List**, **Day-End Balance Check**, **Due Book**, **Mobile Banking Report**, **Wallet & Opening Setup**.

## 10b. Client Payment, Client Receive and Shop Visit

Client Payment and Client Receive use the API; Shop Visit is kept in the browser until its API exists (`features/clients/money-data.ts`). The Client Payment and Client Receive pictures also show a "Cashbook balance" box and **Quick Ledger**; those are not built.

- **Client Payment** and **Client Receive**: search a client (+ Add New) with its balance, pay mode, payment or receive amount, discount amount, remarks, Send SMS; Submit, Save & Show, New, View. Their lists: Client Name, Invoice No, Date, Mobile, Amount, Entry.
- **Shop Visit Information**: visit date \*, client type (Client or New), a saved client, client / shop name \*, mobile, address, visited by, next follow-up date, visit purpose, remarks; Save, New, List. **Shop Visit List**: from, to, search, the visits. **Shop Visit Report**: six reports (date wise, client wise, visited by wise, new shop visits, follow-up due, visited by summary) with an "Enable Date Filter" switch.
- **Stock Audit** (Others > Utility): audit date, scan or search an item, its stock, physical stock, the difference, Add; the audited items with Matched, Short and Excess counts and a search; **Stock Audit Report Panel** (Date Wise Stock Audit Report). Nothing here changes the stock; counting an item again on the same day replaces the first count.

## 11. Accounts (pictures in `Accounts/`)

Same record screens and local data (`features/accounts/accounts-data.ts`).

- **Income** and **Expense**: an entry screen (invoice no, date, for an expense also the invoice type; "Add Items" with a **+ New** to the head setup, Search Items, Amount, Add / Cut, the list of Particular Name and Amount, Total Amount, Note, Payment Type) and a list (Invoice No, Date, Invoice Type or Exp Items Name, Amount, Pay Type, Bank Name, Entry).
- **Income Items Setup** and **Expense Items Setup** ("Expense & Income Item Entry"): item name, item type, group, opening balance, amount, remind date (days), Active, Auto Settings, Save, Delete (in the list), New; and the Item List with a search box.
- **Expense Auto Settings**: pick a date and **Run Auto Settings Now**: it makes the month's expense for every active head ticked Auto Settings; running the same month again makes nothing new.
- **Item Wise Income / Expense**: invoice, date, search client (ID, name, address, mobile), search item (code, name), transaction mode, receive or payment amount, discount amount, Is Effect Of Profit, remarks; and the lists.
- **Others Bill** ("Add Other Bill"): invoice, date, name, address, mobile; item name, qty, price, amount, Add / Cut; list of items; total amount, payment, due, remarks; and **Others Bill List**.
- **Cash Transfer** (from and to branch with their balances, transfer amount) and its list; **Cash Adjustment** (cash short or excess, employee, branch; the adjustments listed below); **Cash Count** (how many of each note from ৳1,000 to ৳1, coins, total, "Total only", the software's cash in hand and the difference; nothing is saved).

## 12. Security & Setup (pictures in `Security & Setuup/`)

- **Branch Information** ("Branch Management"): the branch logo (PNG or JPG under 1 MB, with a preview), Branch ID (made once, read only), mobile, branch name, address; "All changes saved" or "Unsaved changes", **Reset** and **Save Changes**. It is kept in the browser until the API exists (`features/security/security-data.ts`).
- **Help Center**: a search box and a card for each task (Create Item, Sales Entry, Bank Payment ...) whose **Start** button opens the screen where it is done. The Bangla descriptions on the cards and the video tutorials are not copied from the picture.

## 13. Menu entries with no design picture

Everything in the sidebar and Menu Dashboard that is not described above: Security & Setup (User Branch Settings, Create Branch, User Management, Project Settings, Ticket, Reminder, Calculator, Sorol Note, Task, SMS, Software Updates) and the SR Sales Commission entry. They open the "not built" page.

## Build order

1. Items, Client, Purchase, Sales and Reports: built, with their API.
2. Employee, Bank and Others: screens built on the web with data kept in the browser. **Current step: the API for them, one module at a time.**
3. The rest of Security & Setup: waiting for its pictures.
