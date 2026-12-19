# LinkedIn draft

I made the supplier API fail on page two of an order import. The question I wanted to answer was simple. Could I restart the job and still trust the sales report?

I built NEXORA as a software engineering student to connect orders, customer follow-ups and financial reporting in one place. Four n8n workflows run against a Node.js API and SQLite.

In my local demo, the first import added 250 synthetic orders. Running it again added zero. Then I made the simulated supplier return three HTTP 503s. NEXORA opened an incident, and I could see exactly which page had committed. After I approved recovery, n8n resumed at page two and the incident closed once page five was verified.

The most useful lesson was to save the orders and the checkpoint in the same transaction. I also tested what happens when a process stops and another one has to pick up the work.

The video shows the 54-second version. The code, tests and full walkthrough are here.

https://github.com/n3emmm/nexora-business-operations-platform

#SoftwareEngineering #n8n #NodeJS #SQLite
