# Admin guide

## Set up the workspace

1. Open the installed app, tap **Unlock workspace**, and verify with the device passcode or supported biometrics.
2. Open **Account → Edit profile** to set the display name and choose a photo from the gallery.
3. Open **Account → Manage fleet → Add vehicle**. Enter the name, plate number, and category, then optionally select a photo and save.

The name and photo are a display profile. Access is tied to the device, so use a company-managed device with access limited to the assigned admin. Tap **Lock workspace** in Account when handing over the device.

## Manage vehicles and reservations

- On **Home**, tap a vehicle card to open its details, edit the vehicle or its photo, or manage its schedule. Open **Today’s pickups and returns** for the day’s rental activity.
- On **Schedule**, use **Day**, **Week**, or **Month** to see availability. Tap **Block dates**, choose the vehicle and status, then select the start and end dates in the calendar. Dates already occupied for that vehicle are marked and unavailable for a new entry. Both dates are included.
- To correct an existing entry, open it from Schedule. **Remove entry** releases its full date range. **Mark available** in the vehicle editor releases only the selected date.
- To retire a vehicle, open **Account → Manage fleet → Remove vehicle**, select it by name and plate, and confirm. Resolve current or upcoming rentals first. The archived vehicle leaves the active fleet and remains available as a filter in Financials for historical transactions.

## Record income and expenses

1. Open **Financials → Add transaction**. Choose **Revenue** or **Expense**, the vehicle, amount, date, and a description. Use 24-hour Manila time, such as `14:30`.
2. Choose **Daily**, **Monthly**, or **Yearly** and select a date. Filter by vehicle to review its revenue, operating expenses, and net profit. Net profit equals recorded revenue minus recorded expenses. A schedule entry does not create a transaction.
3. Tap a transaction to edit it. For older entries that have no time, you can add one when editing.

## Export a transaction report

Open **Financials → Export PDF**. **7 days** includes the selected date and the six preceding days. **Month** covers the full calendar month containing the selected date. Both ranges use the current vehicle filter. Tap **Download PDF** and choose a destination in the device share sheet. In the browser preview, allow the report pop-up and choose **Save as PDF** from the print dialog.

## Receive a BPI payment

1. In the BPI app, use **More → Generate QR**, choose the receiving account, and save the QR image. For a merchant QR, use the reusable image supplied by BPI OneQR. [BPI mobile banking guide](https://www.bpi.com.ph/personal/bank/digital-banking/mobile) · [BPI OneQR](https://www.bpi.com.ph/institutional-banking/cashflow-management/digital-collection-and-payment-solution/bpi-oneqr)
2. In Auto Fleet, open **Account → Add BPI QR** and import the original image from your gallery. Grant photo access when prompted. Use **Manage QR** to replace or remove the image.
3. Tap **Show BPI QR** for the payer to scan and have them check the recipient name. Confirm the credit in BPI, then record the payment manually under **Financials**.

The app stores and displays the QR image. Direct account linking, QR generation inside Auto Fleet, and automatic payment confirmation require a separate payment integration.

## Keep records on the device

The installed app stores workspace records and photos in app-local storage. There is no shared account, sync, or in-app backup and restore. Save transaction PDFs to a business-controlled location as needed. A PDF is a financial report and cannot restore vehicles, scheduling records, profile data, or photos. Clearing app data, uninstalling, or replacing the device can leave existing records inaccessible.
