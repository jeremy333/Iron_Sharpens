# Connect the Iron Sharpens request board (one time, about 10 minutes)

Use your personal Gmail (jsensenig.fs@gmail.com), like the other app pieces.

1. Go to sheets.google.com and create a blank sheet named **Iron Sharpens Requests**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's in the editor, paste in all of **Code.gs**, and click **Save** (the disk icon).
4. Click **Deploy → New deployment**. Click the gear next to "Select type" and choose **Web app**.
   - Description: Iron Sharpens requests
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, then **Authorize access**, and approve with your Gmail account. If Google warns that the app isn't verified, click **Advanced → Go to (project name)**. It's your own script.
6. Copy the **Web app URL** (it ends in `/exec`).
7. In GitHub, open `requests.js`, click the pencil (edit), and paste the URL between the quotes on this line:
   `const REQUESTS_URL = '';`
   Then click **Commit changes**. (Or send Claude the URL and get an updated requests.js back.)

The **Requests** and **Votes** tabs are created automatically the first time someone uses the board.

**Managing requests:** in the Requests tab, change the **status** column to Planned, In progress, or Done; it shows on everyone's board. Delete a row to remove a request.

**If you change Code.gs later:** Deploy → Manage deployments → edit (pencil) → Version: **New version** → Deploy. The URL stays the same.

Menu names in Google's editor may differ slightly from what's written here.
