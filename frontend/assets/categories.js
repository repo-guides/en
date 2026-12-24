export const categories = [
 {id:'layer1',name:'Layer 1 & Protocols',icon:'cube',color:'violet',description:'Consensus, execution clients, validators and network infrastructure.'},
 {id:'scaling',name:'Layer 2 & Scaling',icon:'chip',color:'blue',description:'Rollups, execution layers, settlement and scaling protocols.'},
 {id:'defi',name:'DeFi & Finance',icon:'database',color:'mint',description:'Lending, trading, liquidity, payments and financial instruments.'},
 {id:'smart-contracts',name:'Smart Contract Languages & Libraries',formerName:'Smart Contracts',icon:'code',color:'amber',description:'Contract languages, compilers, runtimes and reusable contract components.'},
 {id:'wallets',name:'Wallets & Identity',icon:'lock',color:'pink',description:'Signing, custody, account systems and verifiable digital identity.'},
 {id:'developer-tools',name:'Web3 Developer Tools',icon:'terminal',color:'blue',description:'SDKs, protocol libraries, testing and developer infrastructure.'},
 {id:'interoperability',name:'Interoperability & Bridges',icon:'grid',color:'violet',description:'Cross-chain messaging, asset transfer and multi-chain integration.'},
 {id:'data',name:'Oracles & Analytics',icon:'database',color:'amber',description:'Blockchain indexing, data feeds, analytics and oracle infrastructure.'},
 {id:'security',name:'Security & Auditing',icon:'shield',color:'mint',description:'Secure contract libraries, vulnerability research and defensive tooling.'},
 {id:'privacy-crypto',name:'Privacy & Zero-Knowledge',icon:'lock',color:'violet',description:'Cryptographic proofs, confidential transactions and private computation.'},
 {id:'compute',name:'Decentralized Compute, Storage & DePIN',formerName:'Decentralized Compute & Storage',icon:'cloud',color:'blue',description:'Distributed computing, cloud marketplaces, decentralized storage and physical infrastructure networks.'},
 {id:'governance',name:'Governance & DAOs',icon:'users',color:'pink',description:'Protocol governance, ecosystem coordination and decentralized organizations.'},
 {id:'bitcoin',name:'Bitcoin & Mining',icon:'chip',color:'amber',description:'Bitcoin infrastructure, mining protocols and mining applications.'},
 {id:'ai',name:'AI & Web3',icon:'spark',color:'violet',description:'On-chain agent infrastructure, machine payments and decentralized AI.'},
];
export const routeIds=['','signin','repositories','saved','about','privacy',...categories.map(c=>c.id)];
export const legacyRoutes={web3:'repositories','web-development':'developer-tools','cloud-devops':'compute',applications:'repositories',systems:'layer1'};
export function getRoute(path,basePath){const relative=path.startsWith(basePath)?path.slice(basePath.length):'not-found';const route=relative.replace(/(?:^|\/)index\.html$/,'').replace(/^\/+|\/+$/g,'');return Object.hasOwn(legacyRoutes,route)?legacyRoutes[route]:route;}
