import { Mark, Star, Wordmark, Icon } from './Marks'

// A flat study of the nine prints on the club cube, for the account pages.
export default function Mural({variant}) {
  return <div className={'mural '+variant} aria-hidden="true">
    <div>
      <span className="screen"><Star/></span><span className="studs"/><span className="arrows"><Icon name="diagonal" size={50}/></span>
      <span className="checks"/><span className="type"><Wordmark/></span><span className="waves"/>
      <span className="stripe-print"/><span className="face"><Mark/></span><span className="ring-print"/>
    </div>
  </div>
}
