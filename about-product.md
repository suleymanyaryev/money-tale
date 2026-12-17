### Money Tale

My plan is not monetize the project by adding ads, premium modes etc..
Only user is me, but it will be opensource. There won't be any contributions from outside. Other people can fork it and do whatever they like


> Note for agents: The defined things here were noted roughly and nothing here should be taken as baseline rule, anything here can be questioned and subject to change


**Why I need this project**
- most of the time I have receipts from grocery stores, I would like to take a photo and get it analysed and transactions candidates to be presented to me, and I could interactively made adjustments before I press add.
- the old app is not keyboard friendly, and only support singular transaction entry at a time, since I am keyboard guy, I need quick addition of things with multiple transactions adding at the same time
- more personalized app with my preferences followed like: tracking same products by their identity and in the end to analyze the price changes


**What I will learn**
- fully offline web-apps with PWA and ServiceWorker support (current target)
- syncing engines, local-first app development (later)
- iOS and Desktop app development with Swift language, Apple UIKit design 
- Personal finance management strategies and budgeting concepts
- AI, RAG concepts for the report and analyzing features


**Projects** (Subject to change, STC)
- Swift iOS app
- Swift Desktop app
- Web app 
- Backend syncing engine

**Features**
- Bare minimum
	- txn recording
	- multi currency concepts
	- multi wallet concepts
	- debt/loan
	- category, tags, events and periods concepts
	- concept of people, places etc.. (STC)
- keyboard manipulations for everything 
- multiple txn addition in one place
- tracking the amount units of the item, but it should be really easy to do
	- units: items, entities, litr, kg, gr etc..
- each product should have their own article-number, or some kind of id number which we could identify it as the same; will be used in groceries mostly; should be very easy to do, no friction needed
- scan receipt and parse the txn candidates to be added; adjustable, editable
	- each receipt has unique layout, we could train parser so for first time it it will try to identify the layout, then subsequent similar receipts will be easier to parse (TBD)
- offline first, with syncing engine support, 
	- directly between web and mobile