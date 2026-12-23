export const categories = [
 {id:'ai',name:'AI & Machine Learning',icon:'spark',color:'violet',description:'Intelligent agents, model tooling, inference and ML infrastructure.'},
 {id:'developer-tools',name:'Developer Tools',icon:'terminal',color:'blue',description:'Editors, testing, command-line tools and developer productivity.'},
 {id:'web-development',name:'Web & App Development',icon:'code',color:'mint',description:'Frameworks, UI libraries, mobile tooling and application APIs.'},
 {id:'cloud-devops',name:'Cloud & DevOps',icon:'cloud',color:'blue',description:'Containers, deployment, observability and infrastructure.'},
 {id:'data',name:'Databases & Data Engineering',icon:'database',color:'amber',description:'Storage engines, query systems and data pipelines.'},
 {id:'security',name:'Security & Privacy',icon:'shield',color:'mint',description:'Defensive tooling, identity, privacy and secure software.'},
 {id:'applications',name:'Open-source Applications',icon:'grid',color:'pink',description:'Useful desktop, mobile and self-hosted software.'},
 {id:'systems',name:'Systems, Languages & Embedded',icon:'chip',color:'amber',description:'Compilers, low-level libraries, firmware and runtimes.'},
 {id:'web3',name:'Web3 & Blockchain',icon:'cube',color:'violet',description:'Blockchain infrastructure, developer SDKs and decentralized apps.'},
];
export const routeIds=['','signin','repositories','saved','about','privacy',...categories.map(c=>c.id)];
export function getRoute(path,basePath){const relative=path.startsWith(basePath)?path.slice(basePath.length):'not-found';return relative.replace(/(?:^|\/)index\.html$/,'').replace(/^\/+|\/+$/g,'');}
